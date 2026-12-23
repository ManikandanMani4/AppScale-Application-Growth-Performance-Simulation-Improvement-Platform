
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from google.api_core.exceptions import GoogleAPICallError

from app.ai_engine.comparison_engine import compare_application_features
from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.firebase import get_firestore_db
from app.schemas.comparison_schema import ComparisonRequest

logger = get_logger("appscale.comparison")

router = APIRouter(
    prefix="/api/comparison",
    tags=["Feature Comparison"],
)


def _serialize_comparison(document):
    record = document.to_dict() or {}

    created_at = record.get("created_at")
    if created_at is not None:
        record["created_at"] = (
            created_at.isoformat()
            if hasattr(created_at, "isoformat")
            else str(created_at)
        )

    record["id"] = document.id
    return record


@router.post("/compare")
def compare_features(
    data: ComparisonRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()
        user_id = str(current_user["id"])

        # Verify application ownership when an application ID is supplied.
        if data.application_id is not None:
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

            application = application_doc.to_dict() or {}

            if str(application.get("user_id")) != user_id:
                raise HTTPException(
                    status_code=403,
                    detail="You do not have permission to access this application",
                )

        comparison = compare_application_features(
            own_name=data.application_name,
            own_features=data.own_features,
            competitor_name=data.competitor_name,
            competitor_features=data.competitor_features,
        )

        comparison_id = str(uuid4())

        record = {
            "id": comparison_id,
            "user_id": user_id,
            "application_id": (
                str(data.application_id)
                if data.application_id is not None
                else None
            ),
            "application_name": data.application_name,
            "competitor_name": data.competitor_name,
            "comparison_json": comparison,
            "created_at": datetime.now(timezone.utc),
        }

        db.collection("feature_comparisons").document(
            comparison_id
        ).set(record)

        return {
            "comparison_id": comparison_id,
            "saved": True,
            "comparison": comparison,
        }

    except HTTPException:
        raise
    except GoogleAPICallError as error:
        logger.error("Firestore comparison operation failed: %s", error)
        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )
    except Exception as error:
        logger.exception("Feature comparison failed: %s", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to compare application features",
        )


@router.get("/history")
def get_comparison_history(
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()

        documents = (
            db.collection("feature_comparisons")
            .where("user_id", "==", str(current_user["id"]))
            .order_by("created_at", direction="DESCENDING")
            .limit(30)
            .stream()
        )

        rows = [_serialize_comparison(doc) for doc in documents]

        return {"history": rows}

    except GoogleAPICallError as error:
        logger.error("Failed to fetch comparison history: %s", error)
        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )
    except Exception as error:
        logger.exception("Failed to fetch comparison history: %s", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to load comparison history",
        )
