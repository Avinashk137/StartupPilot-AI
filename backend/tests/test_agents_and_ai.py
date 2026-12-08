"""Tests for agent pipeline triggers, retry/resume logic, orchestrator, watchdog, and AI failover."""
import json
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from backend.agents.agents import SECTION_KEYS
from backend.agents.orchestrator import AgentOrchestrator, TABLE_MAP
from backend.agents.watchdog import ProjectWatchdog
from backend.core.exceptions import AIServiceException
from backend.services.ai.ai_service import AIService, ProviderState
from backend.services.ai.base_provider import BaseAIProvider
from backend.services.ai.models import AIResponse, ErrorType
from backend.tests.conftest import make_valid_section_data


class DummyProvider(BaseAIProvider):
    """Fake AI provider for testing AIService failover without real API calls."""

    def __init__(self, name: str, outcomes: list[AIResponse | Exception], api_key: str = "fake-key"):
        self._name = name
        self._outcomes = list(outcomes)
        self._api_key = api_key
        self.calls = 0

    @property
    def provider_name(self) -> str:
        return self._name

    @property
    def model_name(self) -> str:
        return f"{self._name}-test-model"

    async def generate(self, prompt: str, system_prompt=None, temperature: float = 0.7, max_tokens: int = 8192) -> AIResponse:
        self.calls += 1
        outcome = self._outcomes.pop(0) if len(self._outcomes) > 1 else self._outcomes[0]
        if isinstance(outcome, Exception):
            raise outcome
        return outcome

    async def is_available(self) -> bool:
        return bool(self._api_key)


class TestRunAgentsEndpoint:
    def test_run_invalid_json_and_validation_error(self, client, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))
        headers = {"Authorization": "Bearer valid-token"}

        bad_json = client.post(
            "/api/v1/projects/proj-1/run",
            headers={**headers, "Content-Type": "application/json"},
            content="{not-valid-json",
        )
        assert bad_json.status_code == 400
        assert "invalid json" in bad_json.json()["error"].lower()

        bad_schema = client.post(
            "/api/v1/projects/proj-1/run",
            headers=headers,
            json={"retry_mode": "not-a-bool", "requested_reports": "not-a-list"},
        )
        assert bad_schema.status_code == 400
        assert "validation failed" in bad_schema.json()["error"].lower()

    def test_run_already_processing_returns_409_unless_stalled(self, client, fake_supabase, sample_project):
        fresh_proj = deepcopy(sample_project)
        fresh_proj["status"] = "processing"
        fresh_proj["heartbeat"] = datetime.now(timezone.utc).isoformat()
        fake_supabase.tables["projects"].append(fresh_proj)

        res_conflict = client.post(
            "/api/v1/projects/proj-1/run",
            headers={"Authorization": "Bearer valid-token"},
            json={},
        )
        assert res_conflict.status_code == 409

        # Now make heartbeat stale (>120s) -> should reset and launch new run
        fake_supabase.tables["projects"][0]["heartbeat"] = (
            datetime.now(timezone.utc) - timedelta(seconds=200)
        ).isoformat()

        with patch("backend.api.projects._run_agent_pipeline", new_callable=AsyncMock) as mock_pipeline:
            res_ok = client.post(
                "/api/v1/projects/proj-1/run",
                headers={"Authorization": "Bearer valid-token"},
                json={},
            )
            assert res_ok.status_code == 200
            assert res_ok.json()["success"] is True
            mock_pipeline.assert_called_once()

    def test_run_retry_mode_targets_only_failed_and_pending_sections(self, client, fake_supabase, sample_project):
        proj = deepcopy(sample_project)
        proj["status"] = "partial"
        fake_supabase.tables["projects"].append(proj)

        # Mark research, competitor, business_plan completed; finance failed; marketing missing (pending)
        for sk in ("research", "competitor", "business_plan"):
            fake_supabase.tables[TABLE_MAP[sk]].append({"project_id": "proj-1", "status": "completed"})
        fake_supabase.tables[TABLE_MAP["finance"]].append({"project_id": "proj-1", "status": "failed"})

        with patch("backend.api.projects._run_agent_pipeline", new_callable=AsyncMock) as mock_pipeline:
            res = client.post(
                "/api/v1/projects/proj-1/run",
                headers={"Authorization": "Bearer valid-token"},
                json={"retry_mode": True},
            )
            assert res.status_code == 200
            body = res.json()
            assert body["mode"] == "retry"
            assert set(body["target_sections"]) == {"finance", "marketing"}
            mock_pipeline.assert_called_once()

    def test_run_resume_mode_targets_incomplete_and_short_circuits_when_done(self, client, fake_supabase, sample_project):
        proj = deepcopy(sample_project)
        proj["status"] = "partial"
        fake_supabase.tables["projects"].append(proj)

        for sk in ("research", "competitor"):
            fake_supabase.tables[TABLE_MAP[sk]].append({"project_id": "proj-1", "status": "completed"})
        fake_supabase.tables[TABLE_MAP["business_plan"]].append({"project_id": "proj-1", "status": "running"})

        with patch("backend.api.projects._run_agent_pipeline", new_callable=AsyncMock):
            res = client.post(
                "/api/v1/projects/proj-1/run",
                headers={"Authorization": "Bearer valid-token"},
                json={"resume_mode": True},
            )
            assert res.status_code == 200
            body = res.json()
            assert body["mode"] == "resume"
            assert set(body["target_sections"]) == {"business_plan", "finance", "marketing"}

        # Complete remaining sections -> resume_mode should report nothing to resume
        for sk in ("business_plan", "finance", "marketing"):
            fake_supabase.tables[TABLE_MAP[sk]] = [{"project_id": "proj-1", "status": "completed"}]

        # Reset project status back from 'processing' so guard passes
        fake_supabase.tables["projects"][0]["status"] = "partial"
        done_res = client.post(
            "/api/v1/projects/proj-1/run",
            headers={"Authorization": "Bearer valid-token"},
            json={"resume_mode": True},
        )
        assert done_res.status_code == 200
        assert "nothing to resume" in done_res.json()["message"].lower()


def _detect_section(prompt: str) -> str:
    prefixes = {
        "research": "Conduct market research for this startup:",
        "competitor": "Analyze the competitive landscape for this startup:",
        "business_plan": "Create a comprehensive business plan for this startup:",
        "finance": "Create financial projections for this startup:",
        "marketing": "Create a comprehensive marketing strategy for this startup:",
    }
    for sk, prefix in prefixes.items():
        if prompt.startswith(prefix):
            return sk
    raise AssertionError(f"Unknown section prompt prefix: {prompt[:80]}")


class TestAgentOrchestratorRetryAndResume:
    @pytest.mark.asyncio
    async def test_full_pipeline_completes_all_five_sections(self, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))
        orchestrator = AgentOrchestrator(fake_supabase)

        async def fake_generate_json(prompt, **kwargs):
            sk = _detect_section(prompt)
            return AIResponse(content="{}", model="m", provider="gemini", tokens_used=250), make_valid_section_data(sk)

        progress_events = []
        with patch("backend.agents.orchestrator.ai_service.generate_json", side_effect=fake_generate_json):
            results = await orchestrator.run(
                sample_project,
                job_id="job-1",
                on_progress=lambda sk, pct, st: progress_events.append((sk, pct, st)),
            )

        assert set(results.keys()) == set(SECTION_KEYS)
        assert fake_supabase.tables["projects"][0]["status"] == "completed"
        assert fake_supabase.tables["projects"][0]["progress_percent"] == 100
        for table in TABLE_MAP.values():
            assert len(fake_supabase.tables[table]) == 1
            assert fake_supabase.tables[table][0]["status"] == "completed"
        assert len(progress_events) == 5

    @pytest.mark.asyncio
    async def test_cache_hit_skips_ai_calls_when_hash_matches(self, fake_supabase, sample_project):
        orchestrator = AgentOrchestrator(fake_supabase)
        proj = deepcopy(sample_project)
        proj["input_hash"] = orchestrator._compute_input_hash(proj)
        fake_supabase.tables["projects"].append(proj)

        for table in TABLE_MAP.values():
            fake_supabase.tables[table].append({"project_id": proj["id"], "status": "completed", "raw_data": {}})

        with patch("backend.agents.orchestrator.ai_service.generate_json", new_callable=AsyncMock) as mock_ai:
            out = await orchestrator.run(proj, job_id="job-cache")
            assert out == {"cached": True}
            mock_ai.assert_not_called()

    @pytest.mark.asyncio
    async def test_research_failure_halts_phase2_and_marks_failed(self, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))
        orchestrator = AgentOrchestrator(fake_supabase)

        with (
            patch(
                "backend.agents.orchestrator.ai_service.generate_json",
                side_effect=AIServiceException("No AI providers available", retryable=False),
            ),
        ):
            results = await orchestrator.run(sample_project, job_id="job-fail")

        assert list(results.keys()) == ["research"]
        assert "error" in results["research"]
        assert fake_supabase.tables["projects"][0]["status"] == "failed"
        assert fake_supabase.tables["research_reports"][0]["status"] == "failed"

    @pytest.mark.asyncio
    async def test_phase2_partial_failure_and_resume_completion(self, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))
        fake_supabase.tables["user_settings"].append(
            {
                "user_id": sample_project["user_id"],
                "auto_retry": False,
                "parallel_agents": False,
            }
        )
        orchestrator = AgentOrchestrator(fake_supabase)

        async def fail_finance(prompt, **kwargs):
            sk = _detect_section(prompt)
            if sk == "finance":
                raise AIServiceException("Finance provider timeout", retryable=False)
            return AIResponse(content="{}", model="m", provider="openai", tokens_used=100), make_valid_section_data(sk)

        with patch("backend.agents.orchestrator.ai_service.generate_json", side_effect=fail_finance):
            await orchestrator.run(sample_project, job_id="job-partial")

        proj_row = fake_supabase.tables["projects"][0]
        assert proj_row["status"] == "partial"
        assert "Financial Report" in proj_row["error_message"]
        assert fake_supabase.tables["financial_reports"][0]["status"] == "failed"

        # Now resume ONLY finance and verify project transitions to completed
        async def succeed_finance(prompt, **kwargs):
            return AIResponse(content="{}", model="m", provider="groq", tokens_used=150), make_valid_section_data("finance")

        with patch("backend.agents.orchestrator.ai_service.generate_json", side_effect=succeed_finance):
            await orchestrator.run(sample_project, job_id="job-resume", target_sections=["finance"])

        assert fake_supabase.tables["projects"][0]["status"] == "completed"
        assert fake_supabase.tables["projects"][0]["progress_percent"] == 100
        assert fake_supabase.tables["financial_reports"][0]["status"] == "completed"

    @pytest.mark.asyncio
    async def test_retry_backoff_recovers_after_transient_error(self, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))
        orchestrator = AgentOrchestrator(fake_supabase)

        calls = 0

        async def flaky_ai(**kwargs):
            nonlocal calls
            calls += 1
            if calls == 1:
                raise AIServiceException("429 Rate limit", retryable=True)
            return AIResponse(content="{}", model="m", provider="gemini", tokens_used=80), make_valid_section_data("research")

        with (
            patch("backend.agents.orchestrator.ai_service.generate_json", side_effect=flaky_ai),
            patch("backend.agents.orchestrator.asyncio.sleep", new_callable=AsyncMock),
        ):
            outcome = await orchestrator._run_agent_with_retry(
                section_key="research",
                project=sample_project,
                project_id=sample_project["id"],
                research_context=None,
                base_progress=0,
                on_progress=None,
                effective_retry_delays=[1, 2],
                effective_max_retries=2,
            )

        assert outcome["success"] is True
        assert outcome["retries"] == 1
        assert calls == 2

    @pytest.mark.asyncio
    async def test_regenerate_section_updates_version_history(self, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))
        for sk in SECTION_KEYS:
            fake_supabase.tables[TABLE_MAP[sk]].append(
                {
                    "id": f"rep-{sk}",
                    "project_id": sample_project["id"],
                    "status": "completed",
                    "version": 1,
                    "previous_versions": [],
                    "raw_data": make_valid_section_data(sk),
                    "provider_used": "gemini",
                }
            )
        orchestrator = AgentOrchestrator(fake_supabase)

        with patch(
            "backend.agents.orchestrator.ai_service.generate_json",
            return_value=(
                AIResponse(content="{}", model="m", provider="claude", tokens_used=300),
                make_valid_section_data("marketing"),
            ),
        ):
            data = await orchestrator.regenerate_section(sample_project, "marketing")

        assert "instagram_posts" in data
        updated = fake_supabase.tables["marketing_reports"][0]
        assert updated["version"] == 2
        assert len(updated["previous_versions"]) == 1
        assert fake_supabase.tables["projects"][0]["status"] == "completed"


class TestWatchdogRecovery:
    @pytest.mark.asyncio
    async def test_watchdog_recovers_stalled_project_and_resumes_incomplete(self, fake_supabase, sample_project):
        stale = (datetime.now(timezone.utc) - timedelta(seconds=150)).isoformat()
        proj = deepcopy(sample_project)
        proj["status"] = "processing"
        proj["heartbeat"] = stale
        proj["current_agent"] = "finance"
        fake_supabase.tables["projects"].append(proj)

        fake_supabase.tables["research_reports"].append({"id": "r1", "project_id": "proj-1", "status": "completed"})
        fake_supabase.tables["financial_reports"].append({"id": "f1", "project_id": "proj-1", "status": "running"})

        watchdog = ProjectWatchdog(fake_supabase)
        with patch("backend.agents.orchestrator.AgentOrchestrator.run", new_callable=AsyncMock) as mock_run:
            await watchdog._check_stalled_projects()

        # Running agent marked failed before resume
        assert fake_supabase.tables["financial_reports"][0]["status"] == "failed"
        mock_run.assert_awaited_once()
        kwargs = mock_run.call_args.kwargs
        assert "finance" in kwargs["target_sections"]
        assert "research" not in kwargs["target_sections"]


class TestAIServiceFailoverAndParsing:
    @pytest.mark.asyncio
    async def test_failover_across_all_five_providers(self):
        service = AIService()
        service._initialized = True
        service._primary_provider = "gemini"
        service._secondary_provider = "openai"
        service._fallback_order = ["gemini", "openai", "groq", "claude", "together"]

        gemini = DummyProvider("gemini", [AIResponse(content="", model="g", provider="gemini", success=False, error="429", error_type=ErrorType.RATE_LIMIT)])
        openai = DummyProvider("openai", [AIResponse(content="", model="o", provider="openai", success=False, error="quota", error_type=ErrorType.QUOTA_EXHAUSTED)])
        groq = DummyProvider("groq", [AIResponse(content="", model="gr", provider="groq", success=False, error="401", error_type=ErrorType.UNAUTHORIZED)])
        claude = DummyProvider("claude", [RuntimeError("socket reset")])
        together = DummyProvider("together", [AIResponse(content='{"ok": true}', model="t", provider="together", tokens_used=42, success=True)])

        for p in (gemini, openai, groq, claude, together):
            service.register_provider(p, ProviderState.HEALTHY)

        resp = await service.generate("hello")
        assert resp.provider == "together"
        assert resp.success is True
        assert service._provider_states["openai"] == ProviderState.QUOTA_EXHAUSTED
        assert service._provider_states["groq"] == ProviderState.UNAVAILABLE

    @pytest.mark.asyncio
    async def test_no_healthy_providers_raises_non_retryable(self):
        service = AIService()
        service._initialized = True
        service._providers = {}
        service._provider_states = {}

        with pytest.raises(AIServiceException) as exc:
            await service.generate("hello")
        assert exc.value.retryable is False

    @pytest.mark.asyncio
    async def test_generate_json_strips_fences_repairs_and_rejects_garbage(self):
        service = AIService()
        service._initialized = True
        service._primary_provider = "gemini"
        service._secondary_provider = None
        service._fallback_order = ["gemini"]

        fenced_provider = DummyProvider(
            "gemini",
            [AIResponse(content='```json\n{"key": "value", "num": 1,}\n```', model="g", provider="gemini", success=True)],
        )
        service.register_provider(fenced_provider, ProviderState.HEALTHY)
        _, parsed = await service.generate_json("prompt")
        assert parsed == {"key": "value", "num": 1}

        bad_provider = DummyProvider(
            "gemini",
            [AIResponse(content="completely invalid plain text without braces", model="g", provider="gemini", success=True)],
        )
        service.register_provider(bad_provider, ProviderState.HEALTHY)
        with pytest.raises(AIServiceException):
            await service.generate_json("prompt")
