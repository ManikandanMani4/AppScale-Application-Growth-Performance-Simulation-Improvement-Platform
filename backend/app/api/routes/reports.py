
import json
from datetime import datetime, timezone
from typing import Literal, Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.firebase import get_firestore_db
from app.services.report_service import build_markdown_report, safe_parse_json

logger = get_logger("appscale.reports")

router = APIRouter(
    prefix="/api/reports",
    tags=["Reports & Analytics"],
)


class GenerateReportRequest(BaseModel):
    application_id: Optional[str] = None
    title: str = Field(
        default="AppScale Comprehensive Report",
        min_length=2,
        max_length=255,
    )
    report_type: Literal["comprehensive", "analysis", "simulation"] = "comprehensive"


def serialize_datetime(value):
    if isinstance(value, datetime):
        return value.isoformat()
    return value


def serialize_document(doc):
    result = doc.to_dict() or {}
    result["id"] = doc.id

    for key, value in list(result.items()):
        if isinstance(value, datetime):
            result[key] = value.isoformat()
        elif key.endswith("_json"):
            result[key] = safe_parse_json(value)

    return result


def fetch_scoped(
    db,
    collection_name: str,
    user_id: str,
    application_id: Optional[str],
    limit: int = 20,
):
    query = db.collection(collection_name).where(
        "user_id", "==", user_id
    )

    documents = query.stream()
    rows = []

    for doc in documents:
        row = serialize_document(doc)

        if application_id is not None:
            if row.get("application_id") != application_id:
                continue

        rows.append(row)

    rows.sort(
        key=lambda row: str(row.get("created_at") or ""),
        reverse=True,
    )

    return rows[:limit]


@router.post("/generate", status_code=status.HTTP_201_CREATED)
def generate_report(
    data: GenerateReportRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_firestore_db()
    user_id = str(current_user["id"])

    try:
        app_row = None

        if data.application_id is not None:
            app_doc = (
                db.collection("applications")
                .document(data.application_id)
                .get()
            )

            if not app_doc.exists:
                raise HTTPException(
                    status_code=404,
                    detail="Application not found",
                )

            app_row = app_doc.to_dict() or {}

            if str(app_row.get("user_id")) != user_id:
                raise HTTPException(
                    status_code=404,
                    detail="Application not found",
                )

            app_row["id"] = app_doc.id

        payload = {
            "title": data.title,
            "report_type": data.report_type,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "generated_by": current_user["email"],
            "application": app_row,
            "analyses": fetch_scoped(
                db, "analyses", user_id, data.application_id, 10
            ),
            "simulations": fetch_scoped(
                db, "simulation_runs", user_id, data.application_id, 25
            ),
            "recommendations": fetch_scoped(
                db, "recommendations", user_id, data.application_id, 30
            ),
            "comparisons": fetch_scoped(
                db, "feature_comparisons", user_id, data.application_id, 10
            ),
        }

        report_id = str(uuid4())

        report_document = {
            "id": report_id,
            "user_id": user_id,
            "application_id": data.application_id,
            "report_type": data.report_type,
            "title": data.title,
            "report_json": payload,
            "created_at": datetime.now(timezone.utc),
        }

        db.collection("reports").document(report_id).create(
            report_document
        )

        return {
            "message": "Report generated successfully",
            "report_id": report_id,
            "report": {
                "id": report_id,
                "title": data.title,
                "report_type": data.report_type,
                "application_id": data.application_id,
                "report_json": payload,
                "created_at": report_document["created_at"].isoformat(),
            },
        }

    except HTTPException:
        raise
    except Exception as error:
        logger.exception("Failed to generate report: %s", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to generate report",
        )


@router.get("/")
def list_reports(
    current_user: dict = Depends(get_current_user),
):
    db = get_firestore_db()
    user_id = str(current_user["id"])

    try:
        documents = (
            db.collection("reports")
            .where("user_id", "==", user_id)
            .stream()
        )

        rows = [serialize_document(doc) for doc in documents]

        rows.sort(
            key=lambda row: str(row.get("created_at") or ""),
            reverse=True,
        )

        return {"reports": rows[:50]}

    except Exception as error:
        logger.exception("Failed to list reports: %s", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to load reports",
        )


@router.get("/{report_id}/download")
def download_report(
    report_id: str,
    format: Literal["json", "markdown"] = Query(default="markdown"),
    current_user: dict = Depends(get_current_user),
):
    db = get_firestore_db()
    user_id = str(current_user["id"])

    try:
        report_doc = (
            db.collection("reports")
            .document(report_id)
            .get()
        )

        if not report_doc.exists:
            raise HTTPException(
                status_code=404,
                detail="Report not found",
            )

        report = report_doc.to_dict() or {}

        if str(report.get("user_id")) != user_id:
            raise HTTPException(
                status_code=404,
                detail="Report not found",
            )

        title = report.get("title", "AppScale Report")
        report_data = report.get("report_json", {})

        if isinstance(report_data, str):
            report_data = safe_parse_json(report_data)

        if format == "json":
            return Response(
                content=json.dumps(report_data, indent=2, default=str),
                media_type="application/json",
                headers={
                    "Content-Disposition": (
                        f'attachment; filename="appscale-report-{report_id}.json"'
                    )
                },
            )

        markdown = build_markdown_report(title, report_data)

        return Response(
            content=markdown,
            media_type="text/markdown; charset=utf-8",
            headers={
                "Content-Disposition": (
                    f'attachment; filename="appscale-report-{report_id}.md"'
                )
            },
        )

    except HTTPException:
        raise
    except Exception as error:
        logger.exception("Failed to download report: %s", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to download report",
        )
