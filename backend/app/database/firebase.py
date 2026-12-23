
import os
from pathlib import Path

import firebase_admin
from firebase_admin import credentials, firestore

from app.core.config import PROJECT_ROOT


def initialize_firebase():
    """Initialize Firebase Admin SDK once."""

    if firebase_admin._apps:
        return firestore.client()

    credentials_path = os.getenv("FIREBASE_CREDENTIALS_PATH")

    if not credentials_path:
        raise RuntimeError(
            "FIREBASE_CREDENTIALS_PATH is not configured in .env"
        )

    path = Path(credentials_path)

    if not path.is_absolute():
        path = Path(__file__).resolve().parents[2] / path

    if not path.exists():
        raise FileNotFoundError(
            f"Firebase credentials not found: {path}"
        )

    credential = credentials.Certificate(str(path))

    firebase_admin.initialize_app(credential)

    return firestore.client()


def get_firestore_db():
    """Return the initialized Firestore client."""

    if not firebase_admin._apps:
        return initialize_firebase()

    return firestore.client()
