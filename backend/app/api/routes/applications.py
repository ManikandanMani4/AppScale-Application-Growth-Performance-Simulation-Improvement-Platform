
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from google.api_core.exceptions import GoogleAPICallError

from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.firebase import get_firestore_db
from app.schemas.application_schema import (
    ApplicationCreate,
    ApplicationUpdate,
)

logger = get_logger("appscale.applications")

router = APIRouter(
    prefix="/api/applications",
    tags=["Application Management"],
)

COLLECTION_NAME = "applications"


def _serialize_document(document) -> dict:
    """Convert Firestore document into API-friendly dictionary."""

    data = document.to_dict()

    created_at = data.get("created_at")

    if created_at is not None:
        data["created_at"] = created_at.isoformat()

    return data


def _get_owned_application(db, application_id: str, user_id: str):
    """Retrieve an application only if it belongs to the current user."""

    document = (
        db.collection(COLLECTION_NAME)
        .document(application_id)
        .get()
    )

    if not document.exists:
        raise HTTPException(
            status_code=404,
            detail="Application not found",
        )

    application = document.to_dict()

    if application.get("user_id") != user_id:
        raise HTTPException(
            status_code=404,
            detail="Application not found",
        )

    return document, application


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_application(
    data: ApplicationCreate,
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()

        application_id = str(uuid4())
        user_id = str(current_user["id"])

        application = {
            "id": application_id,
            "user_id": user_id,
            "app_name": data.app_name,
            "app_type": data.app_type,
            "description": data.description or "",
            "technologies": data.technologies or "",
            "source_type": data.source_type,
            "source_value": data.source_value or "",
            "created_at": datetime.now(timezone.utc),
        }

        db.collection(COLLECTION_NAME).document(
            application_id
        ).create(application)

        return {
            "message": "Application created successfully",
            "application_id": application_id,
            "application": _serialize_document_from_data(application),
        }

    except HTTPException:
        raise

    except GoogleAPICallError:
        logger.exception("Firestore error creating application")
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable",
        )

    except Exception:
        logger.exception("Unexpected error creating application")
        raise HTTPException(
            status_code=500,
            detail="Unable to create application",
        )


def _serialize_document_from_data(data: dict) -> dict:
    """Serialize a newly created application."""

    result = data.copy()

    if result.get("created_at") is not None:
        result["created_at"] = result["created_at"].isoformat()

    return result


@router.get("/")
def get_applications(
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()
        user_id = str(current_user["id"])

        documents = (
            db.collection(COLLECTION_NAME)
            .where("user_id", "==", user_id)
            .order_by("created_at", direction="DESCENDING")
            .stream()
        )

        return [
            _serialize_document(document)
            for document in documents
        ]

    except GoogleAPICallError:
        logger.exception("Firestore error listing applications")
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable",
        )

    except Exception:
        logger.exception("Unexpected error listing applications")
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch applications",
        )


@router.get("/{application_id}")
def get_application(
    application_id: str,
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()

        document, _ = _get_owned_application(
            db,
            application_id,
            str(current_user["id"]),
        )

        return _serialize_document(document)

    except HTTPException:
        raise

    except GoogleAPICallError:
        logger.exception(
            "Firestore error fetching application %s",
            application_id,
        )
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable",
        )

    except Exception:
        logger.exception("Unexpected error fetching application")
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch application",
        )


@router.put("/{application_id}")
def update_application(
    application_id: str,
    data: ApplicationUpdate,
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()

        document, _ = _get_owned_application(
            db,
            application_id,
            str(current_user["id"]),
        )

        updates = {
            "app_name": data.app_name,
            "app_type": data.app_type,
            "description": data.description or "",
            "technologies": data.technologies or "",
            "source_type": data.source_type,
            "source_value": data.source_value or "",
            "updated_at": datetime.now(timezone.utc),
        }

        document.reference.update(updates)

        return {
            "message": "Application updated successfully",
            "application_id": application_id,
        }

    except HTTPException:
        raise

    except GoogleAPICallError:
        logger.exception(
            "Firestore error updating application %s",
            application_id,
        )
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable",
        )

    except Exception:
        logger.exception("Unexpected error updating application")
        raise HTTPException(
            status_code=500,
            detail="Unable to update application",
        )


@router.delete("/{application_id}")
def delete_application(
    application_id: str,
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()

        document, _ = _get_owned_application(
            db,
            application_id,
            str(current_user["id"]),
        )

        document.reference.delete()

        return {
            "message": "Application deleted successfully",
            "application_id": application_id,
        }

    except HTTPException:
        raise

    except GoogleAPICallError:
        logger.exception(
            "Firestore error deleting application %s",
            application_id,
        )
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable",
        )

    except Exception:
        logger.exception("Unexpected error deleting application")
        raise HTTPException(
            status_code=500,
            detail="Unable to delete application",
        )
