
from datetime import datetime, timezone
from typing import Literal, Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from google.api_core.exceptions import GoogleAPICallError
from pydantic import BaseModel, Field

from app.ai_engine.recommendation_engine import generate_improvement_recommendations
from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.firebase import get_firestore_db

logger = get_logger("appscale.recommendations")

router = APIRouter(
    prefix="/api/recommendations",
    tags=["Improvement Suggestions"],
)


class GenerateRecommendationsRequest(BaseModel):
    application_id: Optional[str] = None
    app_name: str = Field(default="Your Application", max_length=200)
    technologies: list[str] = Field(default_factory=list, max_length=50)
    missing_features: list[str] = Field(default_factory=list, max_length=50)
    security_indicators: list[dict] = Field(default_factory=list, max_length=50)
    performance_metrics: Optional[dict] = None
    persist: bool = True


class StatusUpdateRequest(BaseModel):
    status: Literal["pending", "in_progress", "completed", "dismissed"]


def _serialize_recommendation(document):
    record = document.to_dict() or {}
    record["id"] = document.id

    created_at = record.get("created_at")
    if created_at is not None:
        record["created_at"] = (
            created_at.isoformat()
            if hasattr(created_at, "isoformat")
            else str(created_at)
        )

    return record


def _get_owned_application(db, application_id, user_id):
    document = db.collection("applications").document(
        str(application_id)
    ).get()

    if not document.exists:
        raise HTTPException(status_code=404, detail="Application not found")

    application = document.to_dict() or {}

    if str(application.get("user_id")) != str(user_id):
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to access this application",
        )

    return application


@router.post("/generate")
def generate_recommendations(
    data: GenerateRecommendationsRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()
        user_id = str(current_user["id"])

        techs = list(data.technologies)
        app_name = data.app_name

        if data.application_id is not None:
            application = _get_owned_application(
                db, data.application_id, user_id
            )

            if not techs:
                app_name = application.get(
                    "app_name",
                    application.get("name", app_name),
                )

                technologies = application.get("technologies", "")

                if isinstance(technologies, list):
                    techs = technologies
                else:
                    techs = [
                        item.strip()
                        for item in str(technologies or "").split(",")
                        if item.strip()
                    ]

        items = generate_improvement_recommendations(
            app_name=app_name,
            technologies=techs,
            missing_features=data.missing_features,
            security_indicators=data.security_indicators,
            performance_metrics=data.performance_metrics,
        )

        saved = False

        if data.persist:
            collection = db.collection("recommendations")

            # Read this user's records and remove only pending
            # recommendations for the selected application.
            existing_docs = collection.where(
                "user_id", "==", user_id
            ).stream()

            batch = db.batch()

            for document in existing_docs:
                record = document.to_dict() or {}

                if (
                    data.application_id is not None
                    and str(record.get("application_id"))
                    == str(data.application_id)
                    and record.get("status") == "pending"
                ):
                    batch.delete(document.reference)

            now = datetime.now(timezone.utc)

            for item in items:
                recommendation_id = str(uuid4())

                record = {
                    "id": recommendation_id,
                    "user_id": user_id,
                    "application_id": (
                        str(data.application_id)
                        if data.application_id is not None
                        else None
                    ),
                    "title": item.get("title", ""),
                    "category": item.get("category", ""),
                    "priority": item.get("priority", "Medium"),
                    "effort": item.get("effort", ""),
                    "description": item.get("description", ""),
                    "benefit": item.get("benefit", ""),
                    "status": item.get("status", "pending"),
                    "source": item.get("source", ""),
                    "created_at": now,
                }

                batch.set(
                    collection.document(recommendation_id),
                    record,
                )

                item["id"] = recommendation_id

            batch.commit()
            saved = True

        return {
            "recommendations": items,
            "saved": saved,
        }

    except HTTPException:
        raise
    except GoogleAPICallError as error:
        logger.error("Firestore recommendation operation failed: %s", error)
        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )
    except Exception as error:
        logger.exception("Failed to generate recommendations: %s", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to generate recommendations",
        )


@router.get("/")
def list_recommendations(
    application_id: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()
        user_id = str(current_user["id"])

        documents = (
            db.collection("recommendations")
            .where("user_id", "==", user_id)
            .stream()
        )

        rows = []

        for document in documents:
            record = _serialize_recommendation(document)

            if (
                application_id is not None
                and str(record.get("application_id"))
                != str(application_id)
            ):
                continue

            rows.append(record)

        priority_order = {
            "High": 0,
            "Medium": 1,
            "Low": 2,
        }

        rows.sort(
            key=lambda item: (
                priority_order.get(item.get("priority"), 3),
                str(item.get("created_at", "")),
            )
        )

        return {"recommendations": rows}

    except GoogleAPICallError as error:
        logger.error("Failed to list recommendations: %s", error)
        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )
    except Exception as error:
        logger.exception("Failed to list recommendations: %s", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to load recommendations",
        )


@router.patch("/{recommendation_id}/status")
def update_recommendation_status(
    recommendation_id: str,
    data: StatusUpdateRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()

        document_ref = db.collection("recommendations").document(
            recommendation_id
        )

        document = document_ref.get()

        if not document.exists:
            raise HTTPException(
                status_code=404,
                detail="Recommendation not found",
            )

        record = document.to_dict() or {}

        if str(record.get("user_id")) != str(current_user["id"]):
            raise HTTPException(
                status_code=404,
                detail="Recommendation not found",
            )

        document_ref.update({
            "status": data.status,
            "updated_at": datetime.now(timezone.utc),
        })

        return {
            "message": "Recommendation status updated",
            "status": data.status,
        }

    except HTTPException:
        raise
    except GoogleAPICallError as error:
        logger.error("Failed to update recommendation status: %s", error)
        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )
    except Exception as error:
        logger.exception("Failed to update recommendation: %s", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to update recommendation",
        )
