from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from mysql.connector import Error
from pydantic import BaseModel, Field

from app.ai_engine.recommendation_engine import generate_improvement_recommendations
from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.connection import get_db_connection

logger = get_logger("appscale.recommendations")

router = APIRouter(
    prefix="/api/recommendations",
    tags=["Improvement Suggestions"],
)


class GenerateRecommendationsRequest(BaseModel):
    application_id: Optional[int] = None
    app_name: str = Field(default="Your Application", max_length=200)
    technologies: list[str] = Field(default_factory=list, max_length=50)
    missing_features: list[str] = Field(default_factory=list, max_length=50)
    security_indicators: list[dict] = Field(default_factory=list, max_length=50)
    performance_metrics: Optional[dict] = None
    persist: bool = True


class StatusUpdateRequest(BaseModel):
    status: Literal["pending", "in_progress", "completed", "dismissed"]


@router.post("/generate")
def generate_recommendations(
    data: GenerateRecommendationsRequest,
    current_user: dict = Depends(get_current_user),
):
    techs = list(data.technologies)
    app_name = data.app_name

    if data.application_id and not techs:
        conn = get_db_connection()
        if conn:
            cursor = conn.cursor(dictionary=True)
            try:
                cursor.execute(
                    "SELECT app_name, technologies FROM applications WHERE id=%s AND user_id=%s",
                    (data.application_id, current_user["id"]),
                )
                app_row = cursor.fetchone()
                if app_row:
                    app_name = app_row["app_name"]
                    techs = [t.strip() for t in (app_row.get("technologies") or "").split(",") if t.strip()]
            except Error:
                pass
            finally:
                cursor.close()
                conn.close()

    items = generate_improvement_recommendations(
        app_name=app_name,
        technologies=techs,
        missing_features=data.missing_features,
        security_indicators=data.security_indicators,
        performance_metrics=data.performance_metrics,
    )

    saved = False
    if data.persist:
        conn = get_db_connection()
        if conn:
            cursor = conn.cursor()
            try:
                if data.application_id is not None:
                    cursor.execute(
                        "DELETE FROM recommendations WHERE user_id=%s AND application_id=%s AND status='pending'",
                        (current_user["id"], data.application_id),
                    )
                for item in items:
                    cursor.execute(
                        """
                        INSERT INTO recommendations
                          (user_id, application_id, title, category, priority, effort, description, benefit, status, source)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        """,
                        (
                            current_user["id"],
                            data.application_id,
                            item["title"],
                            item["category"],
                            item["priority"],
                            item["effort"],
                            item["description"],
                            item["benefit"],
                            item["status"],
                            item["source"],
                        ),
                    )
                    item["id"] = cursor.lastrowid
                conn.commit()
                saved = True
            except Error as error:
                conn.rollback()
                logger.warning("Could not persist recommendations: %s", error)
            finally:
                cursor.close()
                conn.close()

    return {"recommendations": items, "saved": saved}


@router.get("/")
def list_recommendations(
    application_id: Optional[int] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = conn.cursor(dictionary=True)
    try:
        if application_id is not None:
            cursor.execute(
                """
                SELECT id, application_id, title, category, priority, effort, description, benefit, status, source, created_at
                FROM recommendations
                WHERE user_id = %s AND application_id = %s
                ORDER BY FIELD(priority, 'High', 'Medium', 'Low'), id DESC
                """,
                (current_user["id"], application_id),
            )
        else:
            cursor.execute(
                """
                SELECT id, application_id, title, category, priority, effort, description, benefit, status, source, created_at
                FROM recommendations
                WHERE user_id = %s
                ORDER BY FIELD(priority, 'High', 'Medium', 'Low'), id DESC
                """,
                (current_user["id"],),
            )
        rows = cursor.fetchall()
        for row in rows:
            if row.get("created_at") is not None:
                row["created_at"] = str(row["created_at"])
        return {"recommendations": rows}
    except Error as error:
        logger.error("Failed to list recommendations: %s", error)
        raise HTTPException(status_code=500, detail="Unable to load recommendations")
    finally:
        cursor.close()
        conn.close()


@router.patch("/{recommendation_id}/status")
def update_recommendation_status(
    recommendation_id: int,
    data: StatusUpdateRequest,
    current_user: dict = Depends(get_current_user),
):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = conn.cursor()
    try:
        cursor.execute(
            """
            UPDATE recommendations
            SET status = %s
            WHERE id = %s AND user_id = %s
            """,
            (data.status, recommendation_id, current_user["id"]),
        )
        conn.commit()
        if cursor.rowcount == 0:
            check = conn.cursor()
            check.execute(
                "SELECT id FROM recommendations WHERE id=%s AND user_id=%s",
                (recommendation_id, current_user["id"]),
            )
            exists = check.fetchone()
            check.close()
            if not exists:
                raise HTTPException(status_code=404, detail="Recommendation not found")
        return {"message": "Recommendation status updated", "status": data.status}
    except HTTPException:
        raise
    except Error as error:
        conn.rollback()
        logger.error("Failed to update recommendation status: %s", error)
        raise HTTPException(status_code=500, detail="Unable to update recommendation")
    finally:
        cursor.close()
        conn.close()
