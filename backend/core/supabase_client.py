import logging
from contextvars import ContextVar
from functools import lru_cache
from typing import Optional
from supabase import create_client, Client, ClientOptions
from .config import settings

logger = logging.getLogger(__name__)


def _create_admin_client() -> Client:
    """
    Admin / service-role client.
    Bypasses Row Level Security — use ONLY for server-side operations:
    password reset emails, admin queries, etc.
    Never expose this key to the frontend.
    """
    if not settings.SUPABASE_URL or not settings.SUPABASE_SECRET_KEY:
        raise RuntimeError(
            "Cannot create Supabase admin client: "
            "SUPABASE_URL or SUPABASE_SECRET_KEY is missing. "
            "Check your backend/.env file."
        )
    if settings.SUPABASE_SECRET_KEY.startswith("sb_publishable_"):
        msg = (
            "[Supabase] WARNING: SUPABASE_SECRET_KEY is set to a publishable key "
            "(sb_publishable_...). Admin auth checks and RLS-bypassing database writes "
            "require your Secret key (sb_secret_...) from Supabase Dashboard -> Project Settings -> API Keys."
        )
        logger.warning(msg)
        print(msg, flush=True)
    logger.info("[Supabase] Admin client created (service-role key configured)")
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SECRET_KEY)


def _create_public_client() -> Client:
    """
    Publishable / anon-key client.
    Respects Row Level Security — use for user-facing auth:
    sign_up, sign_in_with_password, etc.
    """
    if not settings.SUPABASE_URL or not settings.SUPABASE_PUBLISHABLE_KEY:
        raise RuntimeError(
            "Cannot create Supabase public client: "
            "SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is missing. "
            "Check your backend/.env file."
        )
    logger.info(
        "[SUPABASE] Creating public client: url=%s, key=%s...%s",
        settings.SUPABASE_URL,
        settings.SUPABASE_PUBLISHABLE_KEY[:16],
        settings.SUPABASE_PUBLISHABLE_KEY[-4:],
    )
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_PUBLISHABLE_KEY)


def create_fresh_public_client() -> Client:
    """
    Create a NEW public client instance.
    Use this for operations that need their own session state (e.g., password reset)
    to avoid mutating the shared singleton's session.
    """
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_PUBLISHABLE_KEY)


# Singletons — created once at startup
supabase_admin: Client = _create_admin_client()
supabase_client: Client = _create_public_client()
_ADMIN_CLIENT_REF: Client = supabase_admin

_request_access_token: ContextVar[Optional[str]] = ContextVar(
    "_request_access_token", default=None
)


def has_secret_key() -> bool:
    """Return True if SUPABASE_SECRET_KEY is configured with a non-publishable key."""
    key = (settings.SUPABASE_SECRET_KEY or "").strip()
    return bool(key) and not key.startswith("sb_publishable_")


def set_request_access_token(token: Optional[str]):
    """Bind the current request's Supabase access token into context."""
    return _request_access_token.set(token)


def reset_request_access_token(ctx_token) -> None:
    """Reset the context access token after an HTTP request completes."""
    _request_access_token.reset(ctx_token)


def get_request_access_token() -> Optional[str]:
    """Return the active request's Supabase access token, if any."""
    return _request_access_token.get()


@lru_cache(maxsize=32)
def create_user_client(access_token: str) -> Client:
    """
    Create a Supabase client scoped to a user's JWT so PostgREST queries
    satisfy Row-Level Security (`auth.uid()`) even when no `sb_secret_...` key is set.
    """
    return create_client(
        settings.SUPABASE_URL,
        settings.SUPABASE_PUBLISHABLE_KEY,
        options=ClientOptions(headers={"Authorization": f"Bearer {access_token}"}),
    )


def resolve_db_client(admin_client: Client, access_token: Optional[str] = None) -> Client:
    """
    Return `supabase_admin` when a secret key (or test mock) is active; otherwise fall
    back to a user-authenticated client so RLS-protected user queries still succeed.
    """
    if admin_client is not _ADMIN_CLIENT_REF:
        return admin_client
    if has_secret_key():
        return admin_client
    token = access_token or get_request_access_token()
    if token:
        return create_user_client(token)
    return admin_client
