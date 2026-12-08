"""Tests for authentication, request validation, and unauthorized access handling."""
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest


class TestAuthValidationAndFlows:
    def test_register_validation_errors(self, client):
        # Invalid email, short password, short full_name
        res = client.post(
            "/api/v1/auth/register",
            json={"email": "not-an-email", "password": "short", "full_name": "A"},
        )
        assert res.status_code == 422
        body = res.json()
        assert body["success"] is False
        assert body["error"] == "Validation error"
        fields = {d["field"] for d in body["details"]}
        assert "body.email" in fields
        assert "body.password" in fields
        assert "body.full_name" in fields

    def test_register_whitespace_name_rejected(self, client):
        res = client.post(
            "/api/v1/auth/register",
            json={"email": "user@example.com", "password": "Password123", "full_name": "   "},
        )
        assert res.status_code == 422

    def test_register_immediate_session_success(self, client, fake_supabase, primary_user):
        fake_supabase.auth.sign_up.return_value = SimpleNamespace(
            user=primary_user,
            session=SimpleNamespace(access_token="acc-123", refresh_token="ref-123"),
        )
        res = client.post(
            "/api/v1/auth/register",
            json={
                "email": "founder@example.com",
                "password": "Password123",
                "full_name": "Alex Founder",
            },
        )
        assert res.status_code == 201
        data = res.json()
        assert data["access_token"] == "acc-123"
        assert data["refresh_token"] == "ref-123"
        assert data["user"]["email"] == "founder@example.com"

    def test_register_email_confirmation_required(self, client, fake_supabase, primary_user):
        fake_supabase.auth.sign_up.return_value = SimpleNamespace(user=primary_user, session=None)
        res = client.post(
            "/api/v1/auth/register",
            json={
                "email": "founder@example.com",
                "password": "Password123",
                "full_name": "Alex Founder",
            },
        )
        assert res.status_code == 201
        data = res.json()
        assert data["success"] is True
        assert data["email_confirmation_required"] is True

    def test_register_duplicate_email_returns_friendly_error(self, client, fake_supabase):
        fake_supabase.auth.sign_up.side_effect = Exception("User already registered")
        res = client.post(
            "/api/v1/auth/register",
            json={
                "email": "dup@example.com",
                "password": "Password123",
                "full_name": "Alex Founder",
            },
        )
        assert res.status_code == 400
        assert "already exists" in res.json()["error"].lower()

    def test_login_validation_and_success(self, client, fake_supabase, primary_user):
        bad_res = client.post("/api/v1/auth/login", json={"email": "bad-email", "password": "123"})
        assert bad_res.status_code == 422

        fake_supabase.auth.sign_in_with_password.return_value = SimpleNamespace(
            user=primary_user,
            session=SimpleNamespace(access_token="tok-abc", refresh_token="ref-abc"),
        )
        ok_res = client.post(
            "/api/v1/auth/login",
            json={"email": "founder@example.com", "password": "Password123"},
        )
        assert ok_res.status_code == 200
        assert ok_res.json()["access_token"] == "tok-abc"

    def test_login_invalid_credentials_returns_401(self, client, fake_supabase):
        fake_supabase.auth.sign_in_with_password.side_effect = Exception("Invalid login credentials")
        res = client.post(
            "/api/v1/auth/login",
            json={"email": "founder@example.com", "password": "wrong-password"},
        )
        assert res.status_code == 401
        assert "incorrect email or password" in res.json()["error"].lower()

    def test_refresh_token_success_and_failure(self, client, fake_supabase):
        fake_supabase.auth.refresh_session.return_value = SimpleNamespace(
            session=SimpleNamespace(access_token="new-acc", refresh_token="new-ref")
        )
        ok = client.post("/api/v1/auth/refresh", json={"refresh_token": "old-ref"})
        assert ok.status_code == 200
        assert ok.json()["access_token"] == "new-acc"

        fake_supabase.auth.refresh_session.return_value = SimpleNamespace(session=None)
        fail = client.post("/api/v1/auth/refresh", json={"refresh_token": "expired-ref"})
        assert fail.status_code == 401

    def test_forgot_and_reset_password(self, client, fake_supabase, primary_user):
        # Even if admin reset throws, forgot-password returns generic success to prevent enumeration
        fake_supabase.auth.reset_password_email.side_effect = Exception("SMTP offline")
        res = client.post("/api/v1/auth/forgot-password", json={"email": "founder@example.com"})
        assert res.status_code == 200
        assert res.json()["success"] is True

        # Validation error on short new_password
        bad_reset = client.post(
            "/api/v1/auth/reset-password",
            json={"access_token": "reset-tok", "new_password": "123"},
        )
        assert bad_reset.status_code == 422

        fake_supabase.auth.update_user.return_value = SimpleNamespace(user=primary_user)
        ok_reset = client.post(
            "/api/v1/auth/reset-password",
            json={"access_token": "reset-tok", "new_password": "NewPassword123"},
        )
        assert ok_reset.status_code == 200
        assert ok_reset.json()["success"] is True

    def test_get_me_update_profile_and_change_password(self, client, fake_supabase, primary_user):
        me = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer valid-token"})
        assert me.status_code == 200
        assert me.json()["data"]["id"] == primary_user.id

        updated_user = SimpleNamespace(
            **{
                **primary_user.__dict__,
                "user_metadata": {**primary_user.user_metadata, "company": "StartupPilot Labs"},
            }
        )
        fake_supabase.auth.admin.update_user_by_id.return_value = SimpleNamespace(user=updated_user)

        prof = client.put(
            "/api/v1/auth/profile",
            json={"company": "StartupPilot Labs"},
            headers={"Authorization": "Bearer valid-token"},
        )
        assert prof.status_code == 200
        assert prof.json()["data"]["company"] == "StartupPilot Labs"

        chg = client.post(
            "/api/v1/auth/change-password",
            json={"new_password": "EvenStrongerPassword1"},
            headers={"Authorization": "Bearer valid-token"},
        )
        assert chg.status_code == 200
        assert chg.json()["success"] is True

        logout = client.post("/api/v1/auth/logout", headers={"Authorization": "Bearer valid-token"})
        assert logout.status_code == 200
        assert logout.json()["success"] is True


class TestUnauthorizedRequests:
    @pytest.mark.parametrize(
        "method,path",
        [
            ("GET", "/api/v1/auth/me"),
            ("PUT", "/api/v1/auth/profile"),
            ("GET", "/api/v1/projects"),
            ("POST", "/api/v1/projects"),
            ("GET", "/api/v1/projects/proj-1"),
            ("GET", "/api/v1/projects/proj-1/status"),
            ("POST", "/api/v1/projects/proj-1/run"),
            ("GET", "/api/v1/projects/proj-1/reports"),
            ("GET", "/api/v1/dashboard/stats"),
            ("GET", "/api/v1/settings"),
            ("GET", "/api/v1/exports"),
        ],
    )
    def test_missing_token_rejected(self, client, method, path):
        res = client.request(method, path)
        assert res.status_code in (401, 403)

    def test_invalid_bearer_token_returns_401(self, client):
        res = client.get("/api/v1/projects", headers={"Authorization": "Bearer totally-invalid"})
        assert res.status_code == 401
        assert "invalid authentication token" in res.json()["error"].lower()

    def test_expired_bearer_token_returns_401(self, client, fake_supabase):
        fake_supabase.auth.get_user.side_effect = Exception("JWT expired")
        res = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer expired-token"})
        assert res.status_code == 401
        assert "expired" in res.json()["error"].lower()

    def test_supabase_api_key_error_returns_503(self, client, fake_supabase):
        fake_supabase.auth.get_user.side_effect = Exception("Unregistered API key")
        res = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer some-token"})
        assert res.status_code == 503

    def test_supabase_network_error_returns_503(self, client, fake_supabase):
        fake_supabase.auth.get_user.side_effect = Exception("Connection reset by peer")
        res = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer some-token"})
        assert res.status_code == 503

    @pytest.mark.asyncio
    async def test_get_current_admin_dependency(self, primary_user, admin_user):
        from fastapi import HTTPException
        from backend.core.dependencies import get_current_admin

        with pytest.raises(HTTPException) as exc:
            await get_current_admin(current_user=primary_user)
        assert exc.value.status_code == 403

        assert await get_current_admin(current_user=admin_user) is admin_user
