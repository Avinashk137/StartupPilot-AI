"""Tests for project request validation, creation, ownership checks, and status responses."""
import hashlib
from copy import deepcopy
from datetime import datetime, timedelta, timezone


def _valid_project_payload(**overrides):
    base = {
        "business_name": "FitCoach AI",
        "business_idea": "AI-powered personalized fitness and nutrition coaching platform for Indian professionals.",
        "industry": "Fitness & Wellness",
        "country": "India",
        "state": "Karnataka",
        "target_audience": "Working professionals",
        "budget": 500000,
        "budget_currency": "INR",
        "goals": "5000 subscribers",
        "business_stage": "idea",
        "risk_appetite": "medium",
        "timeline": "12 Months",
    }
    base.update(overrides)
    return base


class TestProjectValidationAndCreation:
    def test_create_project_validation_errors(self, client):
        headers = {"Authorization": "Bearer valid-token"}

        # Too short name/idea, invalid budget, invalid stage/risk
        res = client.post(
            "/api/v1/projects",
            headers=headers,
            json=_valid_project_payload(
                business_name="A",
                business_idea="Short",
                budget=-100,
                business_stage="unicorn",
                risk_appetite="extreme",
            ),
        )
        assert res.status_code == 422
        body = res.json()
        assert body["success"] is False
        assert body["error"] == "Validation error"
        fields = {d["field"] for d in body["details"]}
        assert "body.business_name" in fields
        assert "body.business_idea" in fields
        assert "body.budget" in fields
        assert "body.business_stage" in fields
        assert "body.risk_appetite" in fields

    def test_create_project_success_sets_defaults_and_logs_activity(self, client, fake_supabase, primary_user):
        res = client.post(
            "/api/v1/projects",
            headers={"Authorization": "Bearer valid-token"},
            json=_valid_project_payload(country="USA", budget_currency="USD"),
        )
        assert res.status_code == 201
        body = res.json()
        assert body["success"] is True
        proj = body["data"]
        assert proj["user_id"] == primary_user.id
        assert proj["status"] == "draft"
        assert proj["progress_percent"] == 0
        # Backend enforces India & INR
        assert proj["country"] == "India"
        assert proj["budget_currency"] == "INR"

        # Activity timeline logged
        assert len(fake_supabase.tables["activity_timeline"]) == 1
        assert fake_supabase.tables["activity_timeline"][0]["project_id"] == proj["id"]

    def test_create_project_succeeds_even_if_activity_log_fails(self, client, fake_supabase):
        fake_supabase.table_errors["activity_timeline"] = Exception("Timeline table unavailable")
        res = client.post(
            "/api/v1/projects",
            headers={"Authorization": "Bearer valid-token"},
            json=_valid_project_payload(),
        )
        assert res.status_code == 201
        assert res.json()["success"] is True

    def test_create_project_rls_error_returns_400(self, client, fake_supabase):
        class RLSError(Exception):
            code = "42501"

        fake_supabase.table_errors["projects"] = RLSError("violates row-level security policy")
        res = client.post(
            "/api/v1/projects",
            headers={"Authorization": "Bearer valid-token"},
            json=_valid_project_payload(),
        )
        assert res.status_code == 400
        assert "permission denied" in res.json()["error"].lower()

    def test_list_projects_pagination_and_filtering(self, client, fake_supabase, sample_project, other_user):
        p1 = deepcopy(sample_project)
        p2 = {**deepcopy(sample_project), "id": "proj-2", "business_name": "EduSpark", "status": "completed"}
        p_other = {**deepcopy(sample_project), "id": "proj-other", "user_id": other_user.id}
        fake_supabase.tables["projects"].extend([p1, p2, p_other])

        res = client.get(
            "/api/v1/projects?status=completed",
            headers={"Authorization": "Bearer valid-token"},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["total"] == 1
        assert len(body["data"]) == 1
        assert body["data"][0]["id"] == "proj-2"


class TestProjectOwnershipChecks:
    def test_get_project_ownership_and_admin_access(self, client, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))

        # Owner allowed
        owner_res = client.get("/api/v1/projects/proj-1", headers={"Authorization": "Bearer valid-token"})
        assert owner_res.status_code == 200
        assert owner_res.json()["data"]["id"] == "proj-1"

        # Admin allowed
        admin_res = client.get("/api/v1/projects/proj-1", headers={"Authorization": "Bearer admin-token"})
        assert admin_res.status_code == 200

        # Non-owner forbidden
        other_res = client.get("/api/v1/projects/proj-1", headers={"Authorization": "Bearer other-token"})
        assert other_res.status_code == 403

        # Missing project -> 404
        missing_res = client.get("/api/v1/projects/does-not-exist", headers={"Authorization": "Bearer valid-token"})
        assert missing_res.status_code == 404

    def test_update_and_delete_project_ownership(self, client, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))

        # Non-owner cannot update
        forb_put = client.put(
            "/api/v1/projects/proj-1",
            headers={"Authorization": "Bearer other-token"},
            json={"business_name": "Hijacked Name"},
        )
        assert forb_put.status_code == 403

        # Owner can update
        ok_put = client.put(
            "/api/v1/projects/proj-1",
            headers={"Authorization": "Bearer valid-token"},
            json={"business_name": "FitCoach Pro", "budget": 750000},
        )
        assert ok_put.status_code == 200
        assert ok_put.json()["data"]["business_name"] == "FitCoach Pro"

        # Non-owner cannot delete
        forb_del = client.delete("/api/v1/projects/proj-1", headers={"Authorization": "Bearer other-token"})
        assert forb_del.status_code == 403

        # Owner can delete
        ok_del = client.delete("/api/v1/projects/proj-1", headers={"Authorization": "Bearer valid-token"})
        assert ok_del.status_code == 200
        assert fake_supabase.tables["projects"] == []

    def test_run_reports_logs_and_regenerate_ownership(self, client, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))
        other_headers = {"Authorization": "Bearer other-token"}

        assert client.post("/api/v1/projects/proj-1/run", headers=other_headers, json={}).status_code == 403
        assert client.get("/api/v1/projects/proj-1/reports", headers=other_headers).status_code == 403
        assert client.get("/api/v1/projects/proj-1/reports/research", headers=other_headers).status_code == 403
        assert client.get("/api/v1/projects/proj-1/agent-logs", headers=other_headers).status_code == 403
        assert (
            client.post("/api/v1/projects/proj-1/reports/research/regenerate", headers=other_headers).status_code
            == 403
        )


class TestProjectStatusResponses:
    def test_status_returns_metadata_and_detects_modified_inputs(self, client, fake_supabase, sample_project):
        from backend.agents.orchestrator import AgentOrchestrator

        orchestrator = AgentOrchestrator(fake_supabase)
        original_hash = orchestrator._compute_input_hash(sample_project)

        proj = deepcopy(sample_project)
        proj["status"] = "completed"
        proj["progress_percent"] = 100
        proj["input_hash"] = original_hash
        proj["ai_diagnostics"] = {"current_job_id": "job-xyz"}
        fake_supabase.tables["projects"].append(proj)

        # Unmodified -> is_modified is False
        res1 = client.get("/api/v1/projects/proj-1/status", headers={"Authorization": "Bearer valid-token"})
        assert res1.status_code == 200
        data1 = res1.json()["data"]
        assert data1["status"] == "completed"
        assert data1["progress_percent"] == 100
        assert data1["is_modified"] is False
        assert data1["job_id"] == "job-xyz"

        # Modify business_idea -> hash mismatch -> is_modified is True
        fake_supabase.tables["projects"][0]["business_idea"] = "Updated completely different startup idea description."
        res2 = client.get("/api/v1/projects/proj-1/status", headers={"Authorization": "Bearer valid-token"})
        assert res2.status_code == 200
        assert res2.json()["data"]["is_modified"] is True

    def test_status_auto_recovers_stalled_processing_project(self, client, fake_supabase, sample_project):
        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=300)).isoformat()
        proj = deepcopy(sample_project)
        proj["status"] = "processing"
        proj["progress_percent"] = 20
        proj["current_agent"] = "competitor"
        proj["heartbeat"] = stale_time
        fake_supabase.tables["projects"].append(proj)
        # Research was already completed, so recovery status should be 'partial'
        fake_supabase.tables["research_reports"].append(
            {"id": "rep-1", "project_id": "proj-1", "status": "completed", "raw_data": {}}
        )

        res = client.get("/api/v1/projects/proj-1/status", headers={"Authorization": "Bearer valid-token"})
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["status"] == "partial"
        assert data["current_agent"] is None
        assert "timed out" in data["error_message"].lower()

    def test_status_auto_recovers_stalled_with_no_reports_to_failed(self, client, fake_supabase, sample_project):
        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=300)).isoformat()
        proj = deepcopy(sample_project)
        proj["status"] = "processing"
        proj["heartbeat"] = stale_time
        fake_supabase.tables["projects"].append(proj)

        res = client.get("/api/v1/projects/proj-1/status", headers={"Authorization": "Bearer valid-token"})
        assert res.status_code == 200
        assert res.json()["data"]["status"] == "failed"

    def test_status_for_other_user_or_missing_returns_404(self, client, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))
        assert client.get("/api/v1/projects/proj-1/status", headers={"Authorization": "Bearer other-token"}).status_code == 404
        assert client.get("/api/v1/projects/missing/status", headers={"Authorization": "Bearer valid-token"}).status_code == 404
