"""Shared pytest fixtures and offline mocks for StartupPilot AI backend tests."""
import os
import sys
import uuid
from copy import deepcopy
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace
from typing import Any, Dict, List, Optional
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient

# Ensure repository root is importable
ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

# Set safe dummy environment variables BEFORE importing backend modules so
# Settings() and create_client() never require backend/.env or real credentials.
os.environ["APP_ENV"] = "test"
os.environ["DEBUG"] = "true"
os.environ["SUPABASE_URL"] = "https://test-project.supabase.co"
os.environ["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test_key_000000000000"
os.environ["SUPABASE_SECRET_KEY"] = "sb_secret_test_key_000000000000"
os.environ["SUPABASE_JWKS_URL"] = ""
os.environ["GEMINI_API_KEY"] = ""
os.environ["OPENAI_API_KEY"] = ""
os.environ["ANTHROPIC_API_KEY"] = ""
os.environ["GROQ_API_KEY"] = ""
os.environ["TOGETHER_API_KEY"] = ""
os.environ["SECRET_KEY"] = "test-secret-key-minimum-32-characters-long"
os.environ["UPLOAD_DIR"] = str(ROOT_DIR / ".pytest_uploads")


@dataclass
class FakeExecuteResult:
    data: Any
    count: Optional[int] = None


class FakeQueryBuilder:
    """In-memory PostgREST-like query builder for Supabase table mocks."""

    def __init__(self, client: "FakeSupabaseClient", table_name: str):
        self._client = client
        self._table_name = table_name
        self._op = "select"
        self._filters: List[tuple[str, str, Any]] = []
        self._payload: Any = None
        self._order_col: Optional[str] = None
        self._order_desc: bool = False
        self._range: Optional[tuple[int, int]] = None
        self._limit: Optional[int] = None
        self._count_mode: Optional[str] = None
        self._maybe_single: bool = False
        self._select_cols: str = "*"

    def select(self, columns: str = "*", count: Optional[str] = None) -> "FakeQueryBuilder":
        if self._op == "select":
            self._select_cols = columns
            self._count_mode = count
        return self

    def insert(self, payload: Any) -> "FakeQueryBuilder":
        self._op = "insert"
        self._payload = payload
        return self

    def update(self, payload: Dict[str, Any]) -> "FakeQueryBuilder":
        self._op = "update"
        self._payload = payload
        return self

    def upsert(self, payload: Dict[str, Any], on_conflict: Optional[str] = None) -> "FakeQueryBuilder":
        self._op = "upsert"
        self._payload = payload
        self._on_conflict = on_conflict or "id"
        return self

    def delete(self) -> "FakeQueryBuilder":
        self._op = "delete"
        return self

    def eq(self, col: str, val: Any) -> "FakeQueryBuilder":
        self._filters.append(("eq", col, val))
        return self

    def ilike(self, col: str, pattern: str) -> "FakeQueryBuilder":
        self._filters.append(("ilike", col, pattern))
        return self

    def order(self, col: str, desc: bool = False) -> "FakeQueryBuilder":
        self._order_col = col
        self._order_desc = desc
        return self

    def range(self, start: int, end: int) -> "FakeQueryBuilder":
        self._range = (start, end)
        return self

    def limit(self, count: int) -> "FakeQueryBuilder":
        self._limit = count
        return self

    def maybe_single(self) -> "FakeQueryBuilder":
        self._maybe_single = True
        return self

    def _matches(self, row: Dict[str, Any]) -> bool:
        for op, col, val in self._filters:
            row_val = row.get(col)
            if op == "eq":
                if str(row_val) != str(val) if isinstance(val, str) and row_val is not None else row_val != val:
                    return False
            elif op == "ilike":
                needle = str(val).strip("%").lower()
                if needle not in str(row_val or "").lower():
                    return False
        return True

    def execute(self) -> FakeExecuteResult:
        # Check for injected table error
        err = self._client.table_errors.get(self._table_name)
        if err is not None:
            raise err

        table = self._client.tables.setdefault(self._table_name, [])

        if self._op == "insert":
            rows_in = self._payload if isinstance(self._payload, list) else [self._payload]
            inserted = []
            now_iso = datetime.now(timezone.utc).isoformat()
            for item in rows_in:
                row = deepcopy(item)
                row.setdefault("id", str(uuid.uuid4()))
                row.setdefault("created_at", now_iso)
                row.setdefault("updated_at", now_iso)
                table.append(row)
                inserted.append(deepcopy(row))
            return FakeExecuteResult(data=inserted, count=len(inserted))

        if self._op == "update":
            updated = []
            for row in table:
                if self._matches(row):
                    row.update(deepcopy(self._payload))
                    updated.append(deepcopy(row))
            return FakeExecuteResult(data=updated, count=len(updated))

        if self._op == "upsert":
            conflict_key = getattr(self, "_on_conflict", "id")
            row_in = deepcopy(self._payload)
            match = None
            for row in table:
                if conflict_key in row_in and row.get(conflict_key) == row_in.get(conflict_key):
                    match = row
                    break
            if match is not None:
                match.update(row_in)
                return FakeExecuteResult(data=[deepcopy(match)], count=1)
            row_in.setdefault("id", str(uuid.uuid4()))
            table.append(row_in)
            return FakeExecuteResult(data=[deepcopy(row_in)], count=1)

        if self._op == "delete":
            kept = []
            deleted = []
            for row in table:
                if self._matches(row):
                    deleted.append(deepcopy(row))
                else:
                    kept.append(row)
            self._client.tables[self._table_name] = kept
            return FakeExecuteResult(data=deleted, count=len(deleted))

        # SELECT
        matched = [deepcopy(r) for r in table if self._matches(r)]
        total_count = len(matched)

        if self._order_col:
            matched.sort(
                key=lambda r: (r.get(self._order_col) is None, str(r.get(self._order_col) or "")),
                reverse=self._order_desc,
            )

        if self._range is not None:
            start, end = self._range
            matched = matched[start : end + 1]
        elif self._limit is not None:
            matched = matched[: self._limit]

        if self._maybe_single:
            return FakeExecuteResult(data=matched[0] if matched else None, count=total_count)

        return FakeExecuteResult(
            data=matched,
            count=total_count if self._count_mode == "exact" else None,
        )


class FakeSupabaseClient:
    """Offline mock of the Supabase Python client (tables + auth + rpc)."""

    def __init__(self):
        self.tables: Dict[str, List[Dict[str, Any]]] = {
            "projects": [],
            "research_reports": [],
            "competitor_reports": [],
            "business_plans": [],
            "financial_reports": [],
            "marketing_reports": [],
            "agent_logs": [],
            "notifications": [],
            "activity_timeline": [],
            "user_settings": [],
            "exports": [],
        }
        self.table_errors: Dict[str, Exception] = {}
        self.tokens: Dict[str, Any] = {}
        self.auth = MagicMock()
        self.auth.admin = MagicMock()
        self.auth.get_user.side_effect = self._default_get_user

    def _default_get_user(self, token: str):
        if token in self.tokens:
            return SimpleNamespace(user=self.tokens[token])
        raise Exception("Invalid JWT: token not found")

    def table(self, name: str) -> FakeQueryBuilder:
        return FakeQueryBuilder(self, name)

    def rpc(self, fn_name: str, params: Optional[Dict[str, Any]] = None):
        mock_exec = MagicMock()
        mock_exec.execute.return_value = FakeExecuteResult(data=None)
        return mock_exec


def make_user(
    user_id: str = "user-111",
    email: str = "founder@example.com",
    full_name: str = "Alex Founder",
    role: str = "user",
) -> SimpleNamespace:
    return SimpleNamespace(
        id=user_id,
        email=email,
        user_metadata={
            "full_name": full_name,
            "role": role,
            "avatar_url": None,
            "bio": None,
            "company": None,
            "phone": None,
        },
        created_at="2026-01-01T00:00:00+00:00",
        last_sign_in_at="2026-01-02T00:00:00+00:00",
    )


def make_valid_section_data(section_key: str) -> Dict[str, Any]:
    """Return schema-valid mock AI output (>500 chars serialized) for any of the 5 report sections."""
    pad = "Detailed market intelligence and actionable insights for Indian startups operating in tier-1 and tier-2 cities with scalable unit economics. " * 4
    payloads = {
        "research": {
            "potential_customers": "15,000 - 25,000",
            "monthly_revenue_opportunity": "₹3.5L - ₹6L per month",
            "business_demand": {"level": "High", "score": 85},
            "target_customers": ["Urban professionals", "SMB founders", "Tech-savvy consumers"],
            "competition_level": {"level": "Medium", "competitor_count": 6},
            "success_potential": {"score": 82, "explanation": "Strong demand with clear differentiation"},
            "pain_points": ["High onboarding cost", "Fragmented tooling", pad],
            "opportunities": ["Tier-2 expansion", "AI automation", pad],
        },
        "competitor": {
            "competitors": [{"name": "RivalOne", "strengths": ["Brand"], "weaknesses": ["Pricing"]}],
            "market_gaps": ["Localized pricing", " vernacular support", pad],
            "swot_analysis": {
                "strengths": ["Agile execution", pad],
                "weaknesses": ["New brand"],
                "opportunities": ["Growing Indian SaaS demand"],
                "threats": ["Incumbent discounting"],
            },
            "competitive_advantages": ["Faster onboarding", "Lower CAC", pad],
        },
        "business_plan": {
            "executive_summary": f"Comprehensive execution roadmap for the venture. {pad}",
            "mission": "Empower Indian SMBs with intelligent automation.",
            "value_proposition": f"10x faster workflows at 40% lower cost. {pad}",
            "revenue_model": {"primary": "Monthly SaaS subscription", "pricing_tiers": ["₹999/mo", "₹2,999/mo"]},
            "growth_strategy": {"phase1": "Launch MVP in Bengaluru", "phase2": "Expand to Delhi NCR & Mumbai"},
        },
        "finance": {
            "startup_costs": [{"item": "Product Development", "amount": 250000}],
            "monthly_costs": [{"item": "Cloud & AI APIs", "amount": 35000}],
            "revenue_forecast": [{"month": 1, "revenue": 100000}, {"month": 6, "revenue": 450000}],
            "profit_forecast": [{"month": 1, "profit": -50000}, {"month": 6, "profit": 180000}],
            "breakeven_analysis": {"months_to_breakeven": 5, "summary": pad},
        },
        "marketing": {
            "instagram_posts": [{"caption": f"Launch smarter today! {pad}", "hashtags": ["#StartupIndia"]}],
            "linkedin_posts": [{"headline": "Scaling in India", "body": pad}],
            "marketing_strategy": {"channels": ["LinkedIn", "SEO", "WhatsApp"], "summary": pad},
            "seo_strategy": {"keywords": ["startup automation india", "ai business planner"], "notes": pad},
        },
    }
    return payloads[section_key]


@pytest.fixture
def fake_supabase() -> FakeSupabaseClient:
    return FakeSupabaseClient()


@pytest.fixture
def primary_user():
    return make_user(user_id="user-111", email="founder@example.com", full_name="Alex Founder")


@pytest.fixture
def other_user():
    return make_user(user_id="user-222", email="other@example.com", full_name="Other User")


@pytest.fixture
def admin_user():
    return make_user(user_id="admin-999", email="admin@example.com", full_name="Admin User", role="admin")


@pytest.fixture
def sample_project(primary_user) -> Dict[str, Any]:
    return {
        "id": "proj-1",
        "user_id": primary_user.id,
        "business_name": "FitCoach AI",
        "business_idea": "AI-powered personalized fitness and nutrition coaching platform for Indian professionals.",
        "industry": "Fitness & Wellness",
        "country": "India",
        "state": "Karnataka",
        "target_audience": "Working professionals aged 24-40",
        "budget": 500000,
        "budget_currency": "INR",
        "goals": "Reach 5,000 paying subscribers in 12 months",
        "business_stage": "idea",
        "risk_appetite": "medium",
        "timeline": "12 Months",
        "status": "draft",
        "progress_percent": 0,
        "current_agent": None,
        "heartbeat": None,
        "input_hash": None,
        "ai_diagnostics": {},
        "created_at": "2026-01-10T10:00:00+00:00",
        "updated_at": "2026-01-10T10:00:00+00:00",
    }


@pytest.fixture
def client(fake_supabase: FakeSupabaseClient, primary_user, other_user, admin_user):
    """FastAPI TestClient with Supabase, watchdog, and AI initialization fully mocked."""
    fake_supabase.tokens["valid-token"] = primary_user
    fake_supabase.tokens["other-token"] = other_user
    fake_supabase.tokens["admin-token"] = admin_user

    fresh_client = MagicMock()
    fresh_client.auth = fake_supabase.auth

    with (
        patch("backend.main.supabase_admin", fake_supabase),
        patch("backend.core.dependencies.supabase_admin", fake_supabase),
        patch("backend.api.auth.supabase_admin", fake_supabase),
        patch("backend.api.auth.create_fresh_public_client", return_value=fresh_client),
        patch("backend.api.projects.supabase_admin", fake_supabase),
        patch("backend.api.reports.supabase_admin", fake_supabase),
        patch("backend.api.dashboard.supabase_admin", fake_supabase),
        patch("backend.api.settings.supabase_admin", fake_supabase),
        patch("backend.api.exports.supabase_admin", fake_supabase),
        patch("backend.main.start_watchdog", new_callable=AsyncMock),
        patch("backend.main.stop_watchdog", new_callable=AsyncMock),
    ):
        from backend.main import create_app

        test_app = create_app()
        with TestClient(test_app, raise_server_exceptions=False) as tc:
            yield tc
