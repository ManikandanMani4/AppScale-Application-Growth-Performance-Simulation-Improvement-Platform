
import json
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field
from google.api_core.exceptions import GoogleAPICallError

from app.ai_engine.code_analyzer import analyze_project
from app.ai_engine.feature_extractor import extract_features
from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.firebase import get_firestore_db
from app.services.github_service import inspect_github_repository
from app.services.upload_service import cleanup_temp_dir, stage_and_extract_zip
from app.services.website_service import inspect_website_url

logger = get_logger("appscale.analysis")

router = APIRouter(
    prefix="/api/analysis",
    tags=["Application Analysis"],
)


class GitHubAnalysisRequest(BaseModel):
    repo_url: str = Field(min_length=10, max_length=500)
    application_id: Optional[str] = None


class WebsiteAnalysisRequest(BaseModel):
    url: str = Field(min_length=8, max_length=500)
    application_id: Optional[str] = None


class MetadataAnalysisRequest(BaseModel):
    application_id: Optional[str] = None
    app_name: str = Field(min_length=1, max_length=200)
    app_type: str = Field(default="Web Application", max_length=80)
    description: str = Field(default="", max_length=2000)
    technologies: str = Field(default="", max_length=500)


def _save_analysis(
    user_id: str,
    application_id: Optional[str],
    source_type: str,
    source_name: str,
    result: dict,
) -> str:
    db = get_firestore_db()

    # Verify that the linked application belongs to this user.
    if application_id:
        app_doc = (
            db.collection("applications")
            .document(str(application_id))
            .get()
        )

        if not app_doc.exists:
            raise HTTPException(
                status_code=404,
                detail="Linked application not found",
            )

        app_data = app_doc.to_dict() or {}

        if str(app_data.get("user_id")) != str(user_id):
            raise HTTPException(
                status_code=403,
                detail="You do not have access to this application",
            )

    analysis_id = str(uuid4())

    analysis_record = {
        "id": analysis_id,
        "user_id": str(user_id),
        "application_id": str(application_id) if application_id else None,
        "source_type": source_type,
        "source_name": source_name[:255],
        "result": result,
        "created_at": datetime.now(timezone.utc),
    }

    db.collection("analyses").document(analysis_id).create(
        analysis_record
    )

    return analysis_id


def _serialize_analysis(document):
    data = document.to_dict() or {}

    created_at = data.get("created_at")

    if created_at is not None:
        data["created_at"] = (
            created_at.isoformat()
            if hasattr(created_at, "isoformat")
            else str(created_at)
        )

    return data


@router.post("/upload")
async def analyze_uploaded_project(
    file: UploadFile = File(...),
    application_id: Optional[str] = Form(default=None),
    current_user: dict = Depends(get_current_user),
):
    temp_dir = None

    try:
        temp_dir, project_root, safe_name = await stage_and_extract_zip(file)

        result = analyze_project(str(project_root))
        result["uploaded_filename"] = safe_name

        analysis_id = _save_analysis(
            current_user["id"],
            application_id,
            "zip",
            safe_name,
            result,
        )

        return {
            "message": "Project analysis completed successfully",
            "user_id": current_user["id"],
            "analysis_id": analysis_id,
            "saved": True,
            "analysis": result,
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Unhandled error during ZIP analysis")
        raise HTTPException(
            status_code=500,
            detail="Unable to analyze uploaded project",
        )
    finally:
        cleanup_temp_dir(temp_dir)


@router.post("/github")
def analyze_github_repo(
    data: GitHubAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        repo_info = inspect_github_repository(data.repo_url)

        techs = (
            [item["language"] for item in repo_info.get("languages", [])]
            + repo_info.get("topics", [])
        )

        features = extract_features(
            text_corpus=(
                f"{repo_info.get('name', '')} "
                f"{repo_info.get('description', '')}"
            ),
            technologies=techs,
        )

        result = {
            **repo_info,
            "technologies": sorted(set(techs)),
            "features": features,
            "total_source_files": 0,
            "api_references": [],
            "database_references": [],
            "security_indicators": [],
        }

        analysis_id = _save_analysis(
            current_user["id"],
            data.application_id,
            "github",
            repo_info["name"],
            result,
        )

        return {
            "message": "GitHub repository inspection completed",
            "analysis_id": analysis_id,
            "saved": True,
            "analysis": result,
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("GitHub analysis failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to analyze GitHub repository",
        )


@router.post("/website")
def analyze_website(
    data: WebsiteAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        info = inspect_website_url(data.url)

        features = extract_features(
            text_corpus=(
                f"{info.get('title', '')} "
                f"{info.get('description', '')}"
            ),
            technologies=info.get("technologies", []),
        )

        sec_indicators = [
            {
                "indicator": (
                    f"{key.replace('_', ' ').title()}: "
                    f"{'present' if value else 'missing'}"
                ),
                "severity": "positive" if value else "warning",
                "file": info["url"],
            }
            for key, value in info.get("security_headers", {}).items()
        ]

        result = {
            **info,
            "project_name": info.get("title") or info["url"],
            "features": features,
            "security_indicators": sec_indicators,
            "api_references": [],
            "database_references": [],
        }

        analysis_id = _save_analysis(
            current_user["id"],
            data.application_id,
            "website",
            info["url"],
            result,
        )

        return {
            "message": "Website inspection completed",
            "analysis_id": analysis_id,
            "saved": True,
            "analysis": result,
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Website analysis failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to analyze website",
        )


@router.post("/metadata")
def analyze_metadata(
    data: MetadataAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        tech_list = [
            tech.strip()
            for tech in data.technologies.split(",")
            if tech.strip()
        ]

        features = extract_features(
            text_corpus=(
                f"{data.app_name} "
                f"{data.app_type} "
                f"{data.description}"
            ),
            technologies=tech_list,
        )

        result = {
            "project_name": data.app_name,
            "total_source_files": 0,
            "technologies": sorted(set(tech_list)),
            "modules": [feature["name"] for feature in features[:8]],
            "api_references": [],
            "database_references": [
                tech for tech in tech_list
                if tech.lower() in (
                    "mysql",
                    "postgresql",
                    "postgres",
                    "mongodb",
                    "sqlite",
                    "redis",
                )
            ],
            "features": features,
            "security_indicators": [
                {
                    "indicator": (
                        "Upload a ZIP archive or connect a repository "
                        "for deeper source inspection"
                    ),
                    "severity": "info",
                    "file": data.app_name,
                }
            ],
            "analysis_type": "Metadata-based static inference",
            "code_execution": False,
        }

        analysis_id = _save_analysis(
            current_user["id"],
            data.application_id,
            "metadata",
            data.app_name,
            result,
        )

        return {
            "message": "Metadata analysis completed",
            "analysis_id": analysis_id,
            "saved": True,
            "analysis": result,
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Metadata analysis failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to analyze application metadata",
        )


@router.get("/history")
def get_analysis_history(
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()

        documents = (
            db.collection("analyses")
            .where("user_id", "==", str(current_user["id"]))
            .order_by("created_at", direction="DESCENDING")
            .limit(50)
            .stream()
        )

        history = [
            _serialize_analysis(document)
            for document in documents
        ]

        return {"history": history}

    except GoogleAPICallError:
        logger.exception("Firestore error loading analysis history")
        raise HTTPException(
            status_code=503,
            detail="Analysis history is currently unavailable",
        )
    except Exception:
        logger.exception("Unable to load analysis history")
        raise HTTPException(
            status_code=500,
            detail="Unable to load analysis history",
        )
