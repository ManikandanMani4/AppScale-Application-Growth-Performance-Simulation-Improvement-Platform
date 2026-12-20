import json
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from mysql.connector import Error
from pydantic import BaseModel, Field

from app.ai_engine.code_analyzer import analyze_project
from app.ai_engine.feature_extractor import extract_features
from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.connection import get_db_connection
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
    application_id: Optional[int] = None


class WebsiteAnalysisRequest(BaseModel):
    url: str = Field(min_length=8, max_length=500)
    application_id: Optional[int] = None


class MetadataAnalysisRequest(BaseModel):
    application_id: Optional[int] = None
    app_name: str = Field(min_length=1, max_length=200)
    app_type: str = Field(default="Web Application", max_length=80)
    description: str = Field(default="", max_length=2000)
    technologies: str = Field(default="", max_length=500)


def _save_analysis(
    user_id: int,
    application_id: Optional[int],
    source_type: str,
    source_name: str,
    result: dict,
) -> Optional[int]:
    connection = get_db_connection()
    if connection is None:
        return None
    cursor = connection.cursor()
    try:
        cursor.execute(
            """
            INSERT INTO analysis_results
              (user_id, application_id, source_type, source_name, result_json)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (user_id, application_id, source_type, source_name[:255], json.dumps(result)),
        )
        connection.commit()
        return cursor.lastrowid
    except Error as error:
        connection.rollback()
        logger.warning("Could not persist analysis result: %s", error)
        return None
    finally:
        cursor.close()
        connection.close()


@router.post("/upload")
async def analyze_uploaded_project(
    file: UploadFile = File(...),
    application_id: Optional[int] = Form(default=None),
    current_user: dict = Depends(get_current_user),
):
    temp_dir = None
    try:
        temp_dir, project_root, safe_name = await stage_and_extract_zip(file)
        result = analyze_project(str(project_root))
        result["uploaded_filename"] = safe_name

        analysis_id = _save_analysis(
            current_user["id"], application_id, "zip", safe_name, result
        )

        return {
            "message": "Project analysis completed successfully",
            "user_id": current_user["id"],
            "analysis_id": analysis_id,
            "saved": analysis_id is not None,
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
    repo_info = inspect_github_repository(data.repo_url)
    techs = [item["language"] for item in repo_info.get("languages", [])] + repo_info.get("topics", [])
    features = extract_features(
        text_corpus=f"{repo_info.get('name', '')} {repo_info.get('description', '')}",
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
        current_user["id"], data.application_id, "github", repo_info["name"], result
    )
    return {
        "message": "GitHub repository inspection completed",
        "analysis_id": analysis_id,
        "saved": analysis_id is not None,
        "analysis": result,
    }


@router.post("/website")
def analyze_website(
    data: WebsiteAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    info = inspect_website_url(data.url)
    features = extract_features(
        text_corpus=f"{info.get('title', '')} {info.get('description', '')}",
        technologies=info.get("technologies", []),
    )
    sec_indicators = [
        {
            "indicator": f"{k.replace('_', ' ').title()}: {'present' if v else 'missing'}",
            "severity": "positive" if v else "warning",
            "file": info["url"],
        }
        for k, v in info.get("security_headers", {}).items()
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
        current_user["id"], data.application_id, "website", info["url"], result
    )
    return {
        "message": "Website inspection completed",
        "analysis_id": analysis_id,
        "saved": analysis_id is not None,
        "analysis": result,
    }


@router.post("/metadata")
def analyze_metadata(
    data: MetadataAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    tech_list = [t.strip() for t in data.technologies.split(",") if t.strip()]
    features = extract_features(
        text_corpus=f"{data.app_name} {data.app_type} {data.description}",
        technologies=tech_list,
    )
    result = {
        "project_name": data.app_name,
        "total_source_files": 0,
        "technologies": sorted(set(tech_list)),
        "modules": [f["name"] for f in features[:8]],
        "api_references": [],
        "database_references": [
            t for t in tech_list
            if t.lower() in ("mysql", "postgresql", "postgres", "mongodb", "sqlite", "redis")
        ],
        "features": features,
        "security_indicators": [
            {
                "indicator": "Upload a ZIP archive or connect a repository for deeper source inspection",
                "severity": "info",
                "file": data.app_name,
            }
        ],
        "analysis_type": "Metadata-based static inference",
        "code_execution": False,
    }
    analysis_id = _save_analysis(
        current_user["id"], data.application_id, "metadata", data.app_name, result
    )
    return {
        "message": "Metadata analysis completed",
        "analysis_id": analysis_id,
        "saved": analysis_id is not None,
        "analysis": result,
    }


@router.get("/history")
def get_analysis_history(current_user: dict = Depends(get_current_user)):
    connection = get_db_connection()
    if connection is None:
        raise HTTPException(status_code=503, detail="Database is currently unavailable")
    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            """
            SELECT id, application_id, source_type, source_name, result_json, created_at
            FROM analysis_results
            WHERE user_id = %s
            ORDER BY id DESC
            LIMIT 50
            """,
            (current_user["id"],),
        )
        rows = cursor.fetchall()
        for row in rows:
            if isinstance(row.get("result_json"), str):
                row["result_json"] = json.loads(row["result_json"])
            if row.get("created_at") is not None:
                row["created_at"] = str(row["created_at"])
        return {"history": rows}
    except Error as error:
        logger.error("Failed to fetch analysis history: %s", error)
        raise HTTPException(status_code=500, detail="Unable to load analysis history")
    finally:
        cursor.close()
        connection.close()
