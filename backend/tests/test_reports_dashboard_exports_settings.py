"""Tests for reports, dashboard, exports, settings, health check, and error handlers."""
from copy import deepcopy
from unittest.mock import patch

from backend.agents.orchestrator import TABLE_MAP
from backend.tests.conftest import make_valid_section_data


class TestHealthAndErrorHandlers:
    def test_root_and_health_check_healthy(self, client):
        root = client.get("/")
        assert root.status_code == 200
        assert root.json()["name"] == "StartupPilot AI"

        health = client.get("/api/health")
        assert health.status_code == 200
        data = health.json()
        assert data["status"] == "healthy"
        assert data["database"]["status"] == "connected"

    def test_health_check_degraded_when_database_errors(self, client, fake_supabase):
        fake_supabase.table_errors["projects"] = Exception("DB unreachable")
        health = client.get("/api/health")
        assert health.status_code == 200
        data = health.json()
        assert data["status"] == "degraded"
        assert data["database"]["status"] == "error"

    def test_unhandled_exception_returns_safe_500_json(self, client, fake_supabase):
        fake_supabase.table_errors["notifications"] = RuntimeError("sensitive internal stack info")
        res = client.get("/api/v1/dashboard/stats", headers={"Authorization": "Bearer valid-token"})
        assert res.status_code == 500
        assert "sensitive" not in res.json()["error"] or "Failed to fetch dashboard stats" in res.json()["error"]


class TestReportsEndpoints:
    def test_get_all_and_specific_reports_statuses(self, client, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))
        fake_supabase.tables["research_reports"].append(
            {
                "id": "r1",
                "project_id": "proj-1",
                "status": "completed",
                "raw_data": make_valid_section_data("research"),
            }
        )
        fake_supabase.tables["competitor_reports"].append(
            {
                "id": "c1",
                "project_id": "proj-1",
                "status": "running",
                "raw_data": {"progress_step": "Analyzing rivals", "progress_percent": 45},
            }
        )
        fake_supabase.tables["financial_reports"].append(
            {
                "id": "f1",
                "project_id": "proj-1",
                "status": "failed",
                "raw_data": {"error": "Rate limited"},
            }
        )

        headers = {"Authorization": "Bearer valid-token"}

        all_res = client.get("/api/v1/projects/proj-1/reports", headers=headers)
        assert all_res.status_code == 200
        reports = all_res.json()["data"]
        assert set(reports.keys()) == {"research", "competitor", "business_plan", "finance", "marketing"}
        assert reports["research"]["available"] is True
        assert reports["competitor"]["status"] == "running"
        assert reports["marketing"]["status"] == "pending"

        # Completed -> 200
        ok = client.get("/api/v1/projects/proj-1/reports/research", headers=headers)
        assert ok.status_code == 200

        # Markdown export -> 200 plain text
        md = client.get("/api/v1/projects/proj-1/reports/research/markdown", headers=headers)
        assert md.status_code == 200
        assert "Potential Customers" in md.text

        # Running -> 202
        running = client.get("/api/v1/projects/proj-1/reports/competitor", headers=headers)
        assert running.status_code == 202

        # Failed -> 404 with failure reason
        failed = client.get("/api/v1/projects/proj-1/reports/financial", headers=headers)
        assert failed.status_code == 404
        assert "rate limited" in failed.json()["error"].lower()

        # Unknown type -> 404
        unknown = client.get("/api/v1/projects/proj-1/reports/nonexistent", headers=headers)
        assert unknown.status_code == 404

    def test_regenerate_report_marks_running_and_schedules_background(self, client, fake_supabase, sample_project):
        fake_supabase.tables["projects"].append(deepcopy(sample_project))
        headers = {"Authorization": "Bearer valid-token"}

        with patch("backend.api.reports._run_single_regeneration") as mock_regen:
            res = client.post("/api/v1/projects/proj-1/reports/business-plan/regenerate", headers=headers)
            assert res.status_code == 200
            assert res.json()["section"] == "business_plan"
            assert fake_supabase.tables[TABLE_MAP["business_plan"]][0]["status"] == "running"
            mock_regen.assert_called_once()


class TestDashboardSettingsAndExports:
    def test_dashboard_stats_and_notifications(self, client, fake_supabase, sample_project, primary_user):
        fake_supabase.tables["projects"].extend(
            [
                {**deepcopy(sample_project), "id": "p1", "status": "completed"},
                {**deepcopy(sample_project), "id": "p2", "status": "partial"},
                {**deepcopy(sample_project), "id": "p3", "status": "failed"},
            ]
        )
        fake_supabase.tables["notifications"].extend(
            [
                {
                    "id": "n1",
                    "user_id": primary_user.id,
                    "project_id": "p1",
                    "title": "Done",
                    "message": "Ready",
                    "notification_type": "success",
                    "is_read": False,
                    "created_at": "2026-01-01T00:00:00Z",
                },
                {
                    "id": "n2",
                    "user_id": primary_user.id,
                    "project_id": "p2",
                    "title": "Partial",
                    "message": "Retry",
                    "notification_type": "warning",
                    "is_read": True,
                    "created_at": "2026-01-02T00:00:00Z",
                },
            ]
        )
        headers = {"Authorization": "Bearer valid-token"}

        stats = client.get("/api/v1/dashboard/stats", headers=headers)
        assert stats.status_code == 200
        d = stats.json()["data"]
        assert d["total_projects"] == 3
        assert d["completed_projects"] == 1
        assert d["partial_projects"] == 1
        assert d["failed_projects"] == 1
        assert d["unread_notifications"] == 1

        read_all = client.put("/api/v1/dashboard/notifications/read-all", headers=headers)
        assert read_all.status_code == 200
        assert all(n["is_read"] for n in fake_supabase.tables["notifications"])

        cleared = client.delete("/api/v1/dashboard/notifications/clear-all", headers=headers)
        assert cleared.status_code == 200
        assert fake_supabase.tables["notifications"] == []

    def test_settings_get_update_whitelist_and_logout_all(self, client, fake_supabase, primary_user):
        headers = {"Authorization": "Bearer valid-token"}

        # First GET auto-creates defaults
        res_get = client.get("/api/v1/settings", headers=headers)
        assert res_get.status_code == 200
        assert res_get.json()["ai_provider"] == "auto"

        # Invalid fields only -> 400
        res_bad = client.put("/api/v1/settings", headers=headers, json={"unknown_hacker_field": True})
        assert res_bad.status_code == 400

        # Valid partial update ignores unknown fields
        res_put = client.put(
            "/api/v1/settings",
            headers=headers,
            json={"theme": "dark", "max_retries": 2, "injected_field": "ignored"},
        )
        assert res_put.status_code == 200
        assert res_put.json()["theme"] == "dark"
        assert res_put.json()["max_retries"] == 2
        assert "injected_field" not in res_put.json()

        res_logout = client.post("/api/v1/settings/logout-all-devices", headers=headers)
        assert res_logout.status_code == 200
        assert fake_supabase.tables["user_settings"][0]["token_version"] == 1

    def test_exports_stats_preview_download_formats_and_delete(self, client, fake_supabase, primary_user):
        fake_supabase.tables["exports"].append(
            {
                "id": "exp-1",
                "user_id": primary_user.id,
                "project_id": "proj-1",
                "project_name": "FitCoach AI",
                "industry": "Fitness",
                "country": "India",
                "report_type": "research",
                "status": "completed",
                "generated_by": "gemini",
                "version": 1,
                "download_count": 0,
                "is_deleted": False,
                "content": {"summary": "Strong market demand.", "highlights": ["High retention", "Low CAC"]},
                "created_at": "2026-01-01T00:00:00Z",
                "updated_at": "2026-01-01T00:00:00Z",
            }
        )
        headers = {"Authorization": "Bearer valid-token"}

        stats = client.get("/api/v1/exports/stats", headers=headers)
        assert stats.status_code == 200
        assert stats.json()["total_reports"] == 1

        preview = client.get("/api/v1/exports/exp-1/preview", headers=headers)
        assert preview.status_code == 200
        assert "Strong market demand" in preview.json()["markdown"]

        csv_dl = client.post("/api/v1/exports/exp-1/download/csv", headers=headers)
        assert csv_dl.status_code == 200
        assert "text/csv" in csv_dl.headers["content-type"]

        docx_dl = client.post("/api/v1/exports/exp-1/download/docx", headers=headers)
        assert docx_dl.status_code == 200
        assert len(docx_dl.content) > 100

        pptx_dl = client.post("/api/v1/exports/exp-1/download/pptx", headers=headers)
        assert pptx_dl.status_code == 200
        assert len(pptx_dl.content) > 100

        bad_fmt = client.post("/api/v1/exports/exp-1/download/exe", headers=headers)
        assert bad_fmt.status_code == 400

        soft_del = client.delete("/api/v1/exports/exp-1", headers=headers)
        assert soft_del.status_code == 200
        assert fake_supabase.tables["exports"][0]["is_deleted"] is True
