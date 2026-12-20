import json

from fastapi import APIRouter, Depends, HTTPException
from mysql.connector import Error

from app.ai_engine.comparison_engine import compare_application_features
from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.connection import get_db_connection
from app.schemas.comparison_schema import ComparisonRequest

logger = get_logger("appscale.comparison")

router = APIRouter(
    prefix="/api/comparison",
    tags=["Feature Comparison"],
)


@router.post("/compare")
def compare_features(
    data: ComparisonRequest,
    current_user: dict = Depends(get_current_user),
):
    comparison = compare_application_features(
        own_name=data.application_name,
        own_features=data.own_features,
        competitor_name=data.competitor_name,
        competitor_features=data.competitor_features,
    )

    comparison_id = None
    conn = get_db_connection()
    if conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                """
                INSERT INTO feature_comparisons
                  (user_id, application_id, competitor_name, comparison_json)
                VALUES (%s, %s, %s, %s)
                """,
                (current_user["id"], data.application_id, data.competitor_name, json.dumps(comparison)),
            )
            conn.commit()
            comparison_id = cursor.lastrowid
        except Error as error:
            conn.rollback()
            logger.warning("Could not persist comparison: %s", error)
        finally:
            cursor.close()
            conn.close()

    return {
        "comparison_id": comparison_id,
        "saved": comparison_id is not None,
        "comparison": comparison,
    }


@router.get("/history")
def get_comparison_history(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(
            """
            SELECT id, application_id, competitor_name, comparison_json, created_at
            FROM feature_comparisons
            WHERE user_id = %s
            ORDER BY id DESC
            LIMIT 30
            """,
            (current_user["id"],),
        )
        rows = cursor.fetchall()
        for row in rows:
            if isinstance(row.get("comparison_json"), str):
                row["comparison_json"] = json.loads(row["comparison_json"])
            if row.get("created_at") is not None:
                row["created_at"] = str(row["created_at"])
        return {"history": rows}
    except Error as error:
        logger.error("Failed to fetch comparison history: %s", error)
        raise HTTPException(status_code=500, detail="Unable to load comparison history")
    finally:
        cursor.close()
        conn.close()
