
import hashlib
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from google.api_core.exceptions import AlreadyExists, GoogleAPICallError
from pydantic import BaseModel, EmailStr, Field, field_validator

from app.auth.dependencies import get_current_user
from app.auth.security import (
    create_access_token,
    hash_password,
    validate_password_bytes,
    verify_password,
)
from app.core.logging import get_logger
from app.database.firebase import get_firestore_db

logger = get_logger("appscale.auth")

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"],
)


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters")
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        validate_password_bytes(value)
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


def get_user_document_id(email: str) -> str:
    """Create a deterministic, non-email-based Firestore document ID."""
    return hashlib.sha256(email.encode("utf-8")).hexdigest()


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest):

    try:
        db = get_firestore_db()

        user_id = get_user_document_id(data.email)

        user = {
            "id": user_id,
            "full_name": data.full_name,
            "email": data.email,
            "password_hash": hash_password(data.password),
            "role": "user",
            "created_at": datetime.now(timezone.utc),
        }

        # create() fails if the document already exists.
        db.collection("users").document(user_id).create(user)

        token = create_access_token(
            user_id,
            data.email,
            data.full_name,
        )

        return {
            "message": "Registration successful",
            "user_id": user_id,
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user_id,
                "full_name": data.full_name,
                "email": data.email,
                "role": "user",
            },
        }

    except AlreadyExists:
        raise HTTPException(
            status_code=409,
            detail="Email already registered",
        )

    except GoogleAPICallError:
        logger.exception("Firestore error during registration")
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable",
        )

    except HTTPException:
        raise

    except Exception:
        logger.exception("Unexpected registration error")
        raise HTTPException(
            status_code=500,
            detail="Unable to complete registration",
        )


@router.post("/login")
def login(data: LoginRequest):

    try:
        db = get_firestore_db()

        user_id = get_user_document_id(data.email)

        document = (
            db.collection("users")
            .document(user_id)
            .get()
        )

        if not document.exists:
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password",
            )

        user = document.to_dict()

        if not verify_password(
            data.password,
            user.get("password_hash", ""),
        ):
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password",
            )

        token = create_access_token(
            user_id,
            user["email"],
            user.get("full_name", ""),
        )

        return {
            "message": "Login successful",
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user_id,
                "full_name": user.get("full_name", ""),
                "email": user["email"],
                "role": user.get("role", "user"),
            },
        }

    except HTTPException:
        raise

    except GoogleAPICallError:
        logger.exception("Firestore error during login")
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable",
        )

    except Exception:
        logger.exception("Unexpected login error")
        raise HTTPException(
            status_code=500,
            detail="Unable to complete login",
        )


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):

    try:
        db = get_firestore_db()

        document = (
            db.collection("users")
            .document(current_user["id"])
            .get()
        )

        if not document.exists:
            raise HTTPException(
                status_code=404,
                detail="User not found",
            )

        user = document.to_dict()

        created_at = user.get("created_at")

        return {
            "user": {
                "id": current_user["id"],
                "full_name": user.get("full_name", ""),
                "email": user.get("email", ""),
                "role": user.get("role", "user"),
                "created_at": (
                    created_at.isoformat()
                    if created_at
                    else None
                ),
            }
        }

    except HTTPException:
        raise

    except GoogleAPICallError:
        logger.exception("Firestore error fetching user profile")
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable",
        )

    except Exception:
        logger.exception("Unexpected profile retrieval error")
        raise HTTPException(
            status_code=500,
            detail="Unable to load user profile",
        )
