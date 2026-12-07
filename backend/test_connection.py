import os
from pathlib import Path
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv(Path(__file__).resolve().parent / ".env")

url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_SECRET_KEY")

if not url or not key:
    print("[ERROR] SUPABASE_URL or SUPABASE_SECRET_KEY not found in backend/.env")
    exit(1)

if key.startswith("sb_publishable_"):
    print("[ERROR] SUPABASE_SECRET_KEY is set to a publishable key (sb_publishable_...). Replace it with your Secret key (sb_secret_...).")
    exit(1)

try:
    supabase: Client = create_client(url, key)
    supabase.auth.admin.list_users()
    print("[OK] Successfully connected to Supabase with Secret key!")
    print(f"Project URL: {url}")
except Exception as e:
    print(f"[ERROR] Failed to connect to Supabase: {e}")
    exit(1)
