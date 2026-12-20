from fastapi import APIRouter, Depends, HTTPException, status
from mysql.connector import Error
from pydantic import BaseModel, Field

from app.analytics.metrics_analysis import summarize_metrics
from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.connection import get_db_connection
from app.monitoring.alert_manager import evaluate_metric_alerts

logger = get_logger("appscale.monitoring")

router = APIRouter(
    prefix="/api/monitoring",
    tags=["Live Monitoring"],
)


class MetricIngestRequest(BaseModel):
    application_id: int
    cpu_percent: float = Field(ge=0, le=100)
    memory_percent: float = Field(ge=0, le=100)
    response_time_ms: float = Field(ge=0, le=60_000)
    requests_per_sec: float = Field(ge=0, le=1_000_000)
    error_rate_percent: float = Field(ge=0, le=100)
    source: str = Field(default="manual", max_length=60)


@router.post("/metrics", status_code=status.HTTP_201_CREATED)
def record_metric(
    data: MetricIngestRequest,
    current_user: dict = Depends(get_current_user),
):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = conn.cursor()
    try:
        cursor.execute(
            "SELECT id FROM applications WHERE id=%s AND user_id=%s",
            (data.application_id, current_user["id"]),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Application not found")

        cursor.execute(
            """
            INSERT INTO monitoring_metrics
              (user_id, application_id, cpu_percent, memory_percent, response_time_ms, requests_per_sec, error_rate_percent, source)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                current_user["id"],
                data.application_id,
                data.cpu_percent,
                data.memory_percent,
                data.response_time_ms,
                data.requests_per_sec,
                data.error_rate_percent,
                data.source,
            ),
        )
        conn.commit()
        alerts = evaluate_metric_alerts(data.model_dump())
        return {"message": "Metric recorded", "metric_id": cursor.lastrowid, "alerts": alerts}
    except HTTPException:
        raise
    except Error as error:
        conn.rollback()
        logger.error("Failed to record metric: %s", error)
        raise HTTPException(status_code=500, detail="Unable to record monitoring metric")
    finally:
        cursor.close()
        conn.close()


@router.get("/metrics/{application_id}")
def get_application_metrics(
    application_id: int,
    current_user: dict = Depends(get_current_user),
):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(
            """
            SELECT id, cpu_percent, memory_percent, response_time_ms, requests_per_sec, error_rate_percent, source, recorded_at
            FROM monitoring_metrics
            WHERE user_id = %s AND application_id = %s
            ORDER BY recorded_at DESC
            LIMIT 60
            """,
            (current_user["id"], application_id),
        )
        rows = cursor.fetchall()
        for row in rows:
            for k in ("cpu_percent", "memory_percent", "response_time_ms", "requests_per_sec", "error_rate_percent"):
                if row.get(k) is not None:
                    row[k] = float(row[k])
            if row.get("recorded_at") is not None:
                row["recorded_at"] = str(row["recorded_at"])

        alerts = evaluate_metric_alerts(rows[0]) if rows else []
        return {
            "metrics": list(reversed(rows)),
            "summary": summarize_metrics(rows),
            "alerts": alerts,
        }
    except Error as error:
        logger.error("Failed to fetch monitoring metrics: %s", error)
        raise HTTPException(status_code=500, detail="Unable to load monitoring metrics")
    finally:
        cursor.close()
        conn.close()
