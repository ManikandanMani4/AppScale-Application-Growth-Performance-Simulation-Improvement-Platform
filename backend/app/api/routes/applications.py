from fastapi import APIRouter, Depends, HTTPException, status
from mysql.connector import Error

from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.connection import get_db_connection
from app.schemas.application_schema import ApplicationCreate, ApplicationUpdate

logger = get_logger("appscale.applications")

router = APIRouter(
    prefix="/api/applications",
    tags=["Application Management"],
)

_SELECT_COLUMNS = (
    "id, user_id, app_name, app_type, description, technologies, "
    "source_type, source_value, created_at"
)


def _serialize_row(row: dict) -> dict:
    if row.get("created_at") is not None:
        row["created_at"] = str(row["created_at"])
    return row


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_application(
    data: ApplicationCreate,
    current_user: dict = Depends(get_current_user),
):
    connection = get_db_connection()
    if connection is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")

    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            """
            INSERT INTO applications
              (user_id, app_name, app_type, description,
               technologies, source_type, source_value)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                current_user["id"],
                data.app_name,
                data.app_type,
                data.description,
                data.technologies,
                data.source_type,
                data.source_value,
            ),
        )
        connection.commit()
        application_id = cursor.lastrowid
        return {
            "message": "Application created successfully",
            "application_id": application_id,
            "application": {
                "id": application_id,
                "user_id": current_user["id"],
                "app_name": data.app_name,
                "app_type": data.app_type,
                "description": data.description,
                "technologies": data.technologies,
                "source_type": data.source_type,
                "source_value": data.source_value,
            },
        }
    except Error as error:
        connection.rollback()
        logger.error("Failed to create application: %s", error)
        raise HTTPException(status_code=500, detail="Unable to create application")
    finally:
        cursor.close()
        connection.close()


@router.get("/")
def get_applications(current_user: dict = Depends(get_current_user)):
    connection = get_db_connection()
    if connection is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")

    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            f"""
            SELECT {_SELECT_COLUMNS}
            FROM applications
            WHERE user_id = %s
            ORDER BY id DESC
            """,
            (current_user["id"],),
        )
        rows = cursor.fetchall()
        return [_serialize_row(row) for row in rows]
    except Error as error:
        logger.error("Failed to list applications: %s", error)
        raise HTTPException(status_code=500, detail="Unable to fetch applications")
    finally:
        cursor.close()
        connection.close()


@router.get("/{application_id}")
def get_application(
    application_id: int,
    current_user: dict = Depends(get_current_user),
):
    connection = get_db_connection()
    if connection is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")

    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            f"""
            SELECT {_SELECT_COLUMNS}
            FROM applications
            WHERE id = %s AND user_id = %s
            """,
            (application_id, current_user["id"]),
        )
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Application not found")
        return _serialize_row(row)
    except HTTPException:
        raise
    except Error as error:
        logger.error("Failed to fetch application %s: %s", application_id, error)
        raise HTTPException(status_code=500, detail="Unable to fetch application")
    finally:
        cursor.close()
        connection.close()


@router.put("/{application_id}")
def update_application(
    application_id: int,
    data: ApplicationUpdate,
    current_user: dict = Depends(get_current_user),
):
    connection = get_db_connection()
    if connection is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")

    cursor = connection.cursor()
    try:
        cursor.execute(
            """
            UPDATE applications
            SET app_name=%s, app_type=%s, description=%s,
                technologies=%s, source_type=%s, source_value=%s
            WHERE id=%s AND user_id=%s
            """,
            (
                data.app_name,
                data.app_type,
                data.description,
                data.technologies,
                data.source_type,
                data.source_value,
                application_id,
                current_user["id"],
            ),
        )
        connection.commit()

        if cursor.rowcount == 0:
            check = connection.cursor()
            try:
                check.execute(
                    "SELECT id FROM applications WHERE id=%s AND user_id=%s",
                    (application_id, current_user["id"]),
                )
                exists = check.fetchone()
            finally:
                check.close()
            if not exists:
                raise HTTPException(status_code=404, detail="Application not found")

        return {"message": "Application updated successfully"}
    except HTTPException:
        raise
    except Error as error:
        connection.rollback()
        logger.error("Failed to update application %s: %s", application_id, error)
        raise HTTPException(status_code=500, detail="Unable to update application")
    finally:
        cursor.close()
        connection.close()


@router.delete("/{application_id}")
def delete_application(
    application_id: int,
    current_user: dict = Depends(get_current_user),
):
    connection = get_db_connection()
    if connection is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")

    cursor = connection.cursor()
    try:
        cursor.execute(
            """
            DELETE FROM applications
            WHERE id=%s AND user_id=%s
            """,
            (application_id, current_user["id"]),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Application not found")
        connection.commit()
        return {"message": "Application deleted successfully"}
    except HTTPException:
        raise
    except Error as error:
        connection.rollback()
        logger.error("Failed to delete application %s: %s", application_id, error)
        raise HTTPException(status_code=500, detail="Unable to delete application")
    finally:
        cursor.close()
        connection.close()
