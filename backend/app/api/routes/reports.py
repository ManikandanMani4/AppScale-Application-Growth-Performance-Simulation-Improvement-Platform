import json
from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from mysql.connector import Error
from pydantic import BaseModel, Field

from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.connection import get_db_connection
from app.services.report_service import build_markdown_report, safe_parse_json

logger = get_logger("appscale.reports")

router = APIRouter(
    prefix="/api/reports",
    tags=["Reports & Analytics"],
)


class GenerateReportRequest(BaseModel):
    application_id: Optional[int] = None
    title: str = Field(default="AppScale Comprehensive Report", min_length=2, max_length=255)
    report_type: Literal["comprehensive", "analysis", "simulation"] = "comprehensive"


@router.post("/generate", status_code=status.HTTP_201_CREATED)
def generate_report(
    data: GenerateReportRequest,
    current_user: dict = Depends(get_current_user),
):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")

    cursor = conn.cursor(dictionary=True)
    try:
        user_id = current_user["id"]
        app_row = None
        if data.application_id is not None:
            cursor.execute(
                "SELECT id, app_name, app_type, description, technologies, source_type, source_value FROM applications WHERE id=%s AND user_id=%s",
                (data.application_id, user_id),
            )
            app_row = cursor.fetchone()
            if not app_row:
                raise HTTPException(status_code=404, detail="Application not found")

        def fetch_scoped(table: str, cols: str, limit: int = 20):
            if data.application_id is not None:
                cursor.execute(
                    f"SELECT {cols} FROM {table} WHERE user_id=%s AND application_id=%s ORDER BY id DESC LIMIT %s",
                    (user_id, data.application_id, limit),
                )
            else:
                cursor.execute(
                    f"SELECT {cols} FROM {table} WHERE user_id=%s ORDER BY id DESC LIMIT %s",
                    (user_id, limit),
                )
            rows = cursor.fetchall()
            for row in rows:
                for k, v in list(row.items()):
                    if k.endswith("_json"):
                        row[k] = safe_parse_json(v)
                    elif k == "created_at" and v is not None:
                        row[k] = str(v)
            return rows

        payload = {
            "title": data.title,
            "report_type": data.report_type,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "generated_by": current_user["email"],
            "application": app_row,
            "analyses": fetch_scoped("analysis_results", "id, source_type, source_name, result_json, created_at", 10),
            "simulations": fetch_scoped("simulation_runs", "id, simulation_type, label, input_json, result_json, created_at", 25),
            "recommendations": fetch_scoped("recommendations", "id, title, category, priority, effort, description, status, created_at", 30),
            "comparisons": fetch_scoped("feature_comparisons", "id, competitor_name, comparison_json, created_at", 10),
        }

        cursor.execute(
            """
            INSERT INTO reports (user_id, application_id, report_type, title, report_json)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (user_id, data.application_id, data.report_type, data.title, json.dumps(payload)),
        )
        conn.commit()
        report_id = cursor.lastrowid
        return {
            "message": "Report generated successfully",
            "report_id": report_id,
            "report": {
                "id": report_id,
                "title": data.title,
                "report_type": data.report_type,
                "application_id": data.application_id,
                "report_json": payload,
                "created_at": payload["generated_at"],
            },
        }
    except HTTPException:
        raise
    except Error as error:
        conn.rollback()
        logger.error("Failed to generate report: %s", error)
        raise HTTPException(status_code=500, detail="Unable to generate report")
    finally:
        cursor.close()
        conn.close()


@router.get("/")
def list_reports(current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(
            """
            SELECT id, application_id, report_type, title, created_at
            FROM reports
            WHERE user_id = %s
            ORDER BY id DESC
            LIMIT 50
            """,
            (current_user["id"],),
        )
        rows = cursor.fetchall()
        for row in rows:
            if row.get("created_at") is not None:
                row["created_at"] = str(row["created_at"])
        return {"reports": rows}
    except Error as error:
        logger.error("Failed to list reports: %s", error)
        raise HTTPException(status_code=500, detail="Unable to load reports")
    finally:
        cursor.close()
        conn.close()


@router.get("/{report_id}/download")
def download_report(
    report_id: int,
    format: Literal["json", "markdown"] = Query(default="markdown"),
    current_user: dict = Depends(get_current_user),
):
    conn = get_db_connection()
    if conn is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(
            "SELECT title, report_json FROM reports WHERE id=%s AND user_id=%s",
            (report_id, current_user["id"]),
        )
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Report not found")
        report_data = safe_parse_json(row["report_json"])

        if format == "json":
            return Response(
                content=json.dumps(report_data, indent=2),
                media_type="application/json",
                headers={"Content-Disposition": f'attachment; filename="appscale-report-{report_id}.json"'},
            )
        md = build_markdown_report(row["title"], report_data)
        return Response(
            content=md,
            media_type="text/markdown; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="appscale-report-{report_id}.md"'},
        )
    except HTTPException:
        raise
    except Error as error:
        logger.error("Failed to download report: %s", error)
        raise HTTPException(status_code=500, detail="Unable to download report")
    finally:
        cursor.close()
        conn.close()
