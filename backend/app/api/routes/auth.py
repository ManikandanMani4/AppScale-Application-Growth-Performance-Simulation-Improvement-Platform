from fastapi import APIRouter, Depends, HTTPException, status
from mysql.connector import Error, IntegrityError
from pydantic import BaseModel, EmailStr, Field, field_validator

from app.auth.dependencies import get_current_user
from app.auth.security import (
    create_access_token,
    hash_password,
    validate_password_bytes,
    verify_password,
)
from app.core.logging import get_logger
from app.database.connection import get_db_connection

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


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest):
    connection = get_db_connection()
    if connection is None:
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable. Please verify MySQL is running.",
        )

    cursor = connection.cursor()
    try:
        password_hash = hash_password(data.password)
        cursor.execute(
            """
            INSERT INTO users (full_name, email, password_hash)
            VALUES (%s, %s, %s)
            """,
            (data.full_name, data.email, password_hash),
        )
        connection.commit()
        user_id = cursor.lastrowid
        token = create_access_token(user_id, data.email, data.full_name)

        return {
            "message": "Registration successful",
            "user_id": user_id,
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user_id,
                "full_name": data.full_name,
                "email": data.email,
            },
        }
    except IntegrityError:
        connection.rollback()
        raise HTTPException(status_code=409, detail="Email already registered")
    except Error as error:
        connection.rollback()
        logger.error("Database error during registration: %s", error)
        raise HTTPException(status_code=500, detail="Unable to complete registration")
    finally:
        cursor.close()
        connection.close()


@router.post("/login")
def login(data: LoginRequest):
    connection = get_db_connection()
    if connection is None:
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable. Please verify MySQL is running.",
        )

    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            """
            SELECT id, full_name, email, password_hash
            FROM users
            WHERE email = %s
            """,
            (data.email,),
        )
        user = cursor.fetchone()

        if not user or not verify_password(data.password, user["password_hash"]):
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password",
            )

        token = create_access_token(
            user["id"],
            user["email"],
            user.get("full_name", ""),
        )

        return {
            "message": "Login successful",
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
            },
        }
    except HTTPException:
        raise
    except Error as error:
        logger.error("Database error during login: %s", error)
        raise HTTPException(status_code=500, detail="Unable to complete login")
    finally:
        cursor.close()
        connection.close()


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    connection = get_db_connection()
    if connection is None:
        return {"user": current_user}

    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            """
            SELECT id, full_name, email, role, created_at
            FROM users
            WHERE id = %s
            """,
            (current_user["id"],),
        )
        user = cursor.fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        if user.get("created_at") is not None:
            user["created_at"] = str(user["created_at"])
        return {"user": user}
    except HTTPException:
        raise
    except Error as error:
        logger.error("Database error fetching user profile: %s", error)
        raise HTTPException(status_code=500, detail="Unable to load user profile")
    finally:
        cursor.close()
        connection.close()
