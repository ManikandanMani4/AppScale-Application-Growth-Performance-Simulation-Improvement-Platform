import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv
from jose import jwt
from passlib.context import CryptContext

# Ensure backend/.env is loaded regardless of current working directory
BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIR / ".env"

if ENV_FILE.exists():
    load_dotenv(dotenv_path=ENV_FILE, override=False)
else:
    load_dotenv(override=False)

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
)

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "").strip()
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256").strip() or "HS256"

try:
    _expire_raw = os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "60").strip()
    TOKEN_EXPIRE_MINUTES = max(5, int(_expire_raw)) if _expire_raw else 60
except ValueError:
    TOKEN_EXPIRE_MINUTES = 60

if not SECRET_KEY:
    raise RuntimeError("JWT_SECRET_KEY is missing from backend/.env")


def validate_password_bytes(password: str) -> None:
    """Enforce bcrypt's 72-byte UTF-8 input limit."""
    if len(password.encode("utf-8")) > 72:
        raise ValueError("Password must not exceed 72 UTF-8 bytes")


def hash_password(password: str) -> str:
    validate_password_bytes(password)
    return pwd_context.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    if len(password.encode("utf-8")) > 72:
        return False
    return pwd_context.verify(password, hashed_password)



def create_access_token(
    user_id: str | int,
    email: str,
    full_name: str = "",
) -> str:
    now = datetime.now(timezone.utc)
    expires = now + timedelta(minutes=TOKEN_EXPIRE_MINUTES)

    payload = {
        "sub": str(user_id),
        "email": email,
        "name": full_name,
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": expires,
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM,
    )

