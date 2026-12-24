
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)
from google.api_core.exceptions import GoogleAPICallError

from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.firebase import get_firestore_db
from app.schemas.application_schema import (
    ApplicationCreate,
    ApplicationUpdate,
)
from app.ai_engine.code_analyzer import analyze_project
from app.services.upload_service import (
    stage_and_extract_zip,
    cleanup_temp_dir,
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
    updated_at = data.get("updated_at")

    if created_at is not None:
        data["created_at"] = created_at.isoformat()

    if updated_at is not None:
        data["updated_at"] = updated_at.isoformat()

    return data


def _serialize_document_from_data(data: dict) -> dict:
    """Serialize a newly created application."""
    result = data.copy()

    for field in ("created_at", "updated_at"):
        if result.get(field) is not None:
            result[field] = result[field].isoformat()

    return result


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


def _technology_text(technologies) -> str:
    """Convert detected technologies into a form-friendly string."""
    if isinstance(technologies, list):
        return ", ".join(str(item) for item in technologies)[:500]

    if isinstance(technologies, dict):
        return ", ".join(str(item) for item in technologies.keys())[:500]

    return str(technologies or "")[:500]


def _infer_application_type(technologies, project_root: Path) -> str:
    """Infer an application type from project files and technologies."""
    files = {
        item.name.lower()
        for item in project_root.iterdir()
        if item.is_file()
    }

    tech_text = " ".join(
        technologies if isinstance(technologies, list)
        else technologies.keys() if isinstance(technologies, dict)
        else [str(technologies or "")]
    ).lower()

    if "android" in tech_text or "flutter" in tech_text:
        return "Mobile Application"

    if "electron" in tech_text or "desktop" in tech_text:
        return "Desktop Application"

    if "fastapi" in tech_text or "django" in tech_text:
        if not any(name in files for name in ("index.html", "vite.config.js")):
            return "API / Backend Service"

    return "Web Application"


# ---------------------------------------------------------
# ZIP INSPECTION
# ---------------------------------------------------------

@router.post("/inspect-zip")
async def inspect_application_zip(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    """
    Inspect an uploaded ZIP and extract application details.
    Does not save an application or create analysis history.
    """
    temp_dir = None

    try:
        if not file.filename or not file.filename.lower().endswith(".zip"):
            raise HTTPException(
                status_code=400,
                detail="Please upload a valid ZIP project file.",
            )

        temp_dir, project_root, safe_name = await stage_and_extract_zip(
            file
        )

        result = analyze_project(str(project_root))

        technologies = result.get("technologies", [])
        project_name = (
            result.get("project_name")
            or Path(safe_name).stem
        )

        application_type = _infer_application_type(
            technologies,
            project_root,
        )

        return {
            "message": "ZIP project inspected successfully",
            "application": {
                "app_name": str(project_name)[:200],
                "app_type": application_type,
                "description": (
                    f"Application extracted from {safe_name}"
                ),
                "technologies": _technology_text(technologies),
                "source_type": "ZIP Project",
                "source_value": safe_name,
            },
            "analysis": {
                "total_source_files": result.get(
                    "total_source_files", 0
                ),
                "languages": result.get("languages", {}),
                "technologies": technologies,
                "modules": result.get("modules", []),
                "api_references": result.get("api_references", []),
                "features": result.get("features", []),
            },
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Failed to inspect uploaded application ZIP")
        raise HTTPException(
            status_code=500,
            detail="Unable to inspect the uploaded ZIP project.",
        )

    finally:
        if temp_dir is not None:
            cleanup_temp_dir(temp_dir)


# ---------------------------------------------------------
# CREATE APPLICATION
# ---------------------------------------------------------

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


# ---------------------------------------------------------
# LIST APPLICATIONS
# ---------------------------------------------------------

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


# ---------------------------------------------------------
# GET SINGLE APPLICATION
# ---------------------------------------------------------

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


# ---------------------------------------------------------
# UPDATE APPLICATION
# ---------------------------------------------------------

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


# ---------------------------------------------------------
# DELETE APPLICATION
# ---------------------------------------------------------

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
