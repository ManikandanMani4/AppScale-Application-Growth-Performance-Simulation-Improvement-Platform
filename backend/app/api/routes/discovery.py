
import hashlib
from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)

from google.api_core.exceptions import GoogleAPICallError

from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.firebase import get_firestore_db
from app.discovery.source_manager import discover_applications
from app.schemas.feature_schema import (
    DiscoveryRequest,
    SaveDiscoveryRequest,
)


logger = get_logger("appscale.discovery")

router = APIRouter(
    prefix="/api/discovery",
    tags=["Similar Application Discovery"],
)


def _saved_document_id(
    user_id: str,
    external_id: str,
) -> str:
    """Generate a stable document ID to prevent duplicate saved discoveries."""

    raw = f"{user_id}:{external_id}"

    return hashlib.sha256(
        raw.encode("utf-8")
    ).hexdigest()


def _serialize_discovery(document):
    record = document.to_dict() or {}

    created_at = record.get("created_at")

    if created_at is not None:
        record["created_at"] = (
            created_at.isoformat()
            if hasattr(created_at, "isoformat")
            else str(created_at)
        )

    if record.get("similarity_score") is not None:
        record["similarity_score"] = float(
            record["similarity_score"]
        )

    record["id"] = document.id

    return record


@router.post("/search")
def search_similar_apps(
    data: DiscoveryRequest,
    current_user: dict = Depends(get_current_user),
):
    query_profile = data.model_dump()

    try:
        db = get_firestore_db()

        if data.application_id:
            application_ref = (
                db.collection("applications")
                .document(str(data.application_id))
            )

            application_doc = application_ref.get()

            if not application_doc.exists:
                raise HTTPException(
                    status_code=404,
                    detail="Application not found",
                )

            app_row = application_doc.to_dict() or {}

            if str(app_row.get("user_id")) != str(
                current_user["id"]
            ):
                raise HTTPException(
                    status_code=403,
                    detail=(
                        "You do not have permission "
                        "to access this application"
                    ),
                )

            query_profile["app_name"] = (
                query_profile.get("app_name")
                or app_row.get("app_name")
                or app_row.get("name")
                or ""
            )

            query_profile["description"] = (
                query_profile.get("description")
                or app_row.get("description")
                or ""
            )

            query_profile["category"] = (
                query_profile.get("category")
                or app_row.get("category")
                or app_row.get("detected_category")
                or ""
            )

            if not query_profile.get("technologies"):
                technologies = app_row.get(
                    "technologies"
                ) or []

                if isinstance(technologies, str):
                    technologies = [
                        item.strip()
                        for item in technologies.split(",")
                        if item.strip()
                    ]

                query_profile["technologies"] = technologies

            if not query_profile.get("features"):
                features = app_row.get("features") or []

                if isinstance(features, str):
                    features = [
                        item.strip()
                        for item in features.split(",")
                        if item.strip()
                    ]

                query_profile["features"] = features

        if not (
            query_profile.get("category")
            or query_profile.get("app_name")
            or query_profile.get("description")
        ):
            raise HTTPException(
                status_code=422,
                detail=(
                    "Provide an application name, category, "
                    "or description before searching."
                ),
            )

        result = discover_applications(
            query_profile=query_profile,
            include_github=data.include_github,
            top_k=data.top_k,
        )

        return {
            "message": (
                "Live similar-application discovery completed"
            ),
            **result,
        }

    except HTTPException:
        raise

    except GoogleAPICallError as error:
        logger.error(
            "Firestore discovery lookup failed: %s",
            error,
        )

        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )

    except Exception as error:
        logger.exception(
            "Similar application search failed: %s",
            error,
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to search for similar applications",
        )


@router.get("/saved")
def list_saved_discoveries(
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()

        documents = (
            db.collection("saved_discoveries")
            .where(
                "user_id",
                "==",
                str(current_user["id"]),
            )
            .stream()
        )

        rows = [
            _serialize_discovery(doc)
            for doc in documents
        ]

        rows.sort(
            key=lambda row: row.get("created_at") or "",
            reverse=True,
        )

        return {"saved": rows}

    except GoogleAPICallError as error:
        logger.error(
            "Failed to list saved discoveries: %s",
            error,
        )

        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )

    except Exception as error:
        logger.exception(
            "Failed to list saved discoveries: %s",
            error,
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to load saved discoveries",
        )


@router.post(
    "/saved",
    status_code=status.HTTP_201_CREATED,
)
def save_discovery(
    data: SaveDiscoveryRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()
        user_id = str(current_user["id"])

        if data.application_id:
            application_doc = (
                db.collection("applications")
                .document(str(data.application_id))
                .get()
            )

            if not application_doc.exists:
                raise HTTPException(
                    status_code=404,
                    detail="Application not found",
                )

            app_data = application_doc.to_dict() or {}

            if str(app_data.get("user_id")) != user_id:
                raise HTTPException(
                    status_code=403,
                    detail=(
                        "You do not have permission "
                        "to access this application"
                    ),
                )

        external_id = str(
            data.external_id
        ).strip()

        if not external_id:
            raise HTTPException(
                status_code=422,
                detail="external_id cannot be empty",
            )

        document_id = _saved_document_id(
            user_id,
            external_id,
        )

        document_ref = (
            db.collection("saved_discoveries")
            .document(document_id)
        )

        existing_doc = document_ref.get()

        record = {
            "user_id": user_id,
            "application_id": (
                str(data.application_id)
                if data.application_id
                else None
            ),
            "external_id": external_id,
            "app_name": data.app_name,
            "category": data.category,
            "similarity_score": (
                float(data.similarity_score)
                if data.similarity_score is not None
                else None
            ),
            "metadata_json": data.metadata,
            "created_at": (
                (existing_doc.to_dict() or {}).get(
                    "created_at"
                )
                if existing_doc.exists
                else datetime.now(timezone.utc)
            ),
            "updated_at": datetime.now(timezone.utc),
        }

        document_ref.set(record)

        return {
            "message": "Discovery saved",
            "external_id": external_id,
        }

    except HTTPException:
        raise

    except GoogleAPICallError as error:
        logger.error(
            "Firestore save discovery failed: %s",
            error,
        )

        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )

    except Exception as error:
        logger.exception(
            "Failed to save discovery: %s",
            error,
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save discovery",
        )


@router.delete("/saved/{external_id:path}")
def delete_saved_discovery(
    external_id: str,
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()
        user_id = str(current_user["id"])

        document_id = _saved_document_id(
            user_id,
            external_id,
        )

        document_ref = (
            db.collection("saved_discoveries")
            .document(document_id)
        )

        document = document_ref.get()

        if not document.exists:
            raise HTTPException(
                status_code=404,
                detail="Saved discovery not found",
            )

        document_ref.delete()

        return {
            "message": "Saved discovery removed"
        }

    except HTTPException:
        raise

    except GoogleAPICallError as error:
        logger.error(
            "Firestore delete discovery failed: %s",
            error,
        )

        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )

    except Exception as error:
        logger.exception(
            "Failed to delete discovery: %s",
            error,
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to remove saved discovery",
        )
