import json

from fastapi import APIRouter, Depends, HTTPException, status
from mysql.connector import Error

from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.connection import get_db_connection
from app.discovery.source_manager import discover_applications
from app.schemas.feature_schema import DiscoveryRequest, SaveDiscoveryRequest

logger = get_logger("appscale.discovery")

router = APIRouter(
    prefix="/api/discovery",
    tags=["Similar Application Discovery"],
)


@router.post("/search")
def search_similar_apps(
    data: DiscoveryRequest,
    current_user: dict = Depends(get_current_user),
):
    query_profile = data.model_dump()
    if data.application_id and not data.description:
        conn = get_db_connection()
        if conn:
            cursor = conn.cursor(dictionary=True)
            try:
                cursor.execute(
                    "SELECT app_name, app_type, description, technologies FROM applications WHERE id=%s AND user_id=%s",
                    (data.application_id, current_user["id"]),
                )
                app_row = cursor.fetchone()
                if app_row:
                    query_profile["app_name"] = query_profile["app_name"] or app_row["app_name"]
                    query_profile["description"] = query_profile["description"] or (app_row.get("description") or "")
                    if not query_profile["technologies"] and app_row.get("technologies"):
                        query_profile["technologies"] = [
                            t.strip() for t in app_row["technologies"].split(",") if t.strip()
                        ]
            except Error as error:
                logger.warning("Could not enrich discovery query from DB: %s", error)
            finally:
                cursor.close()
                conn.close()

    result = discover_applications(
        query_profile=query_profile,
        include_github=data.include_github,
        top_k=data.top_k,
    )
    return {
        "message": "Similar applications ranked successfully",
        **result,
    }


@router.get("/saved")
def list_saved_discoveries(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(
            """
            SELECT id, application_id, external_id, app_name, category, similarity_score, metadata_json, created_at
            FROM saved_discoveries
            WHERE user_id = %s
            ORDER BY id DESC
            """,
            (current_user["id"],),
        )
        rows = cursor.fetchall()
        for row in rows:
            if isinstance(row.get("metadata_json"), str):
                row["metadata_json"] = json.loads(row["metadata_json"])
            if row.get("similarity_score") is not None:
                row["similarity_score"] = float(row["similarity_score"])
            if row.get("created_at") is not None:
                row["created_at"] = str(row["created_at"])
        return {"saved": rows}
    except Error as error:
        logger.error("Failed to list saved discoveries: %s", error)
        raise HTTPException(status_code=500, detail="Unable to load saved discoveries")
    finally:
        cursor.close()
        conn.close()


@router.post("/saved", status_code=status.HTTP_201_CREATED)
def save_discovery(
    data: SaveDiscoveryRequest,
    current_user: dict = Depends(get_current_user),
):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = conn.cursor()
    try:
        cursor.execute(
            """
            INSERT INTO saved_discoveries
              (user_id, application_id, external_id, app_name, category, similarity_score, metadata_json)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
              app_name = VALUES(app_name),
              category = VALUES(category),
              similarity_score = VALUES(similarity_score),
              metadata_json = VALUES(metadata_json)
            """,
            (
                current_user["id"],
                data.application_id,
                data.external_id,
                data.app_name,
                data.category,
                data.similarity_score,
                json.dumps(data.metadata),
            ),
        )
        conn.commit()
        return {"message": "Discovery saved", "external_id": data.external_id}
    except Error as error:
        conn.rollback()
        logger.error("Failed to save discovery: %s", error)
        raise HTTPException(status_code=500, detail="Unable to save discovery")
    finally:
        cursor.close()
        conn.close()


@router.delete("/saved/{external_id:path}")
def delete_saved_discovery(
    external_id: str,
    current_user: dict = Depends(get_current_user),
):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = conn.cursor()
    try:
        cursor.execute(
            "DELETE FROM saved_discoveries WHERE user_id=%s AND external_id=%s",
            (current_user["id"], external_id),
        )
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Saved discovery not found")
        return {"message": "Saved discovery removed"}
    except HTTPException:
        raise
    except Error as error:
        conn.rollback()
        logger.error("Failed to delete saved discovery: %s", error)
        raise HTTPException(status_code=500, detail="Unable to remove saved discovery")
    finally:
        cursor.close()
        conn.close()
