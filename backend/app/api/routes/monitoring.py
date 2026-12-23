
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.analytics.metrics_analysis import summarize_metrics
from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.firebase import get_firestore_db
from app.monitoring.alert_manager import evaluate_metric_alerts

logger = get_logger("appscale.monitoring")

router = APIRouter(
    prefix="/api/monitoring",
    tags=["Live Monitoring"],
)


class MetricIngestRequest(BaseModel):
    application_id: str
    cpu_percent: float = Field(ge=0, le=100)
    memory_percent: float = Field(ge=0, le=100)
    response_time_ms: float = Field(ge=0, le=60_000)
    requests_per_sec: float = Field(ge=0, le=1_000_000)
    error_rate_percent: float = Field(ge=0, le=100)
    source: str = Field(default="manual", max_length=60)


def serialize_metric(doc):
    metric = doc.to_dict() or {}
    metric["id"] = doc.id

    recorded_at = metric.get("recorded_at")
    if isinstance(recorded_at, datetime):
        metric["recorded_at"] = recorded_at.isoformat()

    for key in (
        "cpu_percent",
        "memory_percent",
        "response_time_ms",
        "requests_per_sec",
        "error_rate_percent",
    ):
        if metric.get(key) is not None:
            metric[key] = float(metric[key])

    return metric


@router.post("/metrics", status_code=status.HTTP_201_CREATED)
def record_metric(
    data: MetricIngestRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_firestore_db()
    user_id = str(current_user["id"])

    try:
        application = (
            db.collection("applications")
            .document(data.application_id)
            .get()
        )

        if not application.exists:
            raise HTTPException(
                status_code=404,
                detail="Application not found",
            )

        application_data = application.to_dict() or {}

        if str(application_data.get("user_id")) != user_id:
            raise HTTPException(
                status_code=404,
                detail="Application not found",
            )

        metric_id = str(uuid4())

        metric_data = {
            "id": metric_id,
            "user_id": user_id,
            "application_id": data.application_id,
            "cpu_percent": data.cpu_percent,
            "memory_percent": data.memory_percent,
            "response_time_ms": data.response_time_ms,
            "requests_per_sec": data.requests_per_sec,
            "error_rate_percent": data.error_rate_percent,
            "source": data.source,
            "recorded_at": datetime.now(timezone.utc),
        }

        db.collection("monitoring_metrics").document(
            metric_id
        ).create(metric_data)

        alerts = evaluate_metric_alerts(data.model_dump())

        return {
            "message": "Metric recorded",
            "metric_id": metric_id,
            "alerts": alerts,
        }

    except HTTPException:
        raise
    except Exception as error:
        logger.exception("Failed to record metric: %s", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to record monitoring metric",
        )


@router.get("/metrics/{application_id}")
def get_application_metrics(
    application_id: str,
    current_user: dict = Depends(get_current_user),
):
    db = get_firestore_db()
    user_id = str(current_user["id"])

    try:
        application = (
            db.collection("applications")
            .document(application_id)
            .get()
        )

        if not application.exists:
            raise HTTPException(
                status_code=404,
                detail="Application not found",
            )

        application_data = application.to_dict() or {}

        if str(application_data.get("user_id")) != user_id:
            raise HTTPException(
                status_code=404,
                detail="Application not found",
            )

        documents = (
            db.collection("monitoring_metrics")
            .where("user_id", "==", user_id)
            .where("application_id", "==", application_id)
            .stream()
        )

        rows = [
            serialize_metric(doc)
            for doc in documents
        ]

        rows.sort(
            key=lambda row: str(row.get("recorded_at") or ""),
            reverse=True,
        )

        rows = rows[:60]

        alerts = evaluate_metric_alerts(rows[0]) if rows else []

        return {
            "metrics": list(reversed(rows)),
            "summary": summarize_metrics(rows),
            "alerts": alerts,
        }

    except HTTPException:
        raise
    except Exception as error:
        logger.exception(
            "Failed to fetch monitoring metrics: %s",
            error,
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to load monitoring metrics",
        )
