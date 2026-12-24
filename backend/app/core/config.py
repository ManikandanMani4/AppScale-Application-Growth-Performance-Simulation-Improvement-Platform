
import os
from pathlib import Path
from dotenv import load_dotenv

# Resolve backend/.env reliably regardless of current working directory.
BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIR / ".env"

if ENV_FILE.exists():
    load_dotenv(dotenv_path=ENV_FILE, override=False)
else:
    load_dotenv(override=False)


def _get_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        return int(raw.strip())
    except ValueError:
        return default


def _get_list(name: str, default: list[str]) -> list[str]:
    raw = os.getenv(name)
    if not raw or not raw.strip():
        return default
    return [item.strip() for item in raw.split(",") if item.strip()]


# Legacy DB settings retained to avoid breaking existing imports.
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost").strip() or "localhost",
    "port": _get_int("DB_PORT", 3306),
    "user": os.getenv("DB_USER", "root").strip() or "root",
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME", "appscale_db").strip() or "appscale_db",
    "connection_timeout": _get_int("DB_CONNECT_TIMEOUT", 5),
}

DB_POOL_SIZE = max(1, min(20, _get_int("DB_POOL_SIZE", 5)))

CORS_ORIGINS = _get_list(
    "CORS_ORIGINS",
    ["http://localhost:5173", "http://127.0.0.1:5173"],
)

MAX_UPLOAD_SIZE_MB = max(1, min(100, _get_int("MAX_UPLOAD_SIZE_MB", 50)))
MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024

GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "").strip()

# Search provider configuration. Keep the provider key backend-only.
TAVILY_API_KEY = os.getenv("TAVILY_API_KEY", "").strip()
TAVILY_SEARCH_URL = "https://api.tavily.com/search"
TAVILY_TIMEOUT_SECONDS = max(
    5,
    min(60, _get_int("TAVILY_TIMEOUT_SECONDS", 25))
)

PROJECT_ROOT = BACKEND_DIR.parent
DATA_DIR = PROJECT_ROOT / "data"
UPLOAD_ROOT = DATA_DIR / "uploaded_applications"
