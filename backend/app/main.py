from contextlib import asynccontextmanager
from app.api.routes.auth import router as auth_router
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.analysis import router as analysis_router
from app.api.routes.applications import router as applications_router
from app.api.routes.auth import router as auth_router
from app.api.routes.comparison import router as comparison_router
from app.api.routes.discovery import router as discovery_router
from app.api.routes.monitoring import router as monitoring_router
from app.api.routes.recommendations import router as recommendations_router
from app.api.routes.reports import router as reports_router
from app.api.routes.simulation import router as simulation_router
from app.core.config import CORS_ORIGINS
from app.core.logging import get_logger
from app.database.connection import get_db_status, test_db_connection

logger = get_logger("appscale.main")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("Starting AppScale API...")
    db_ok = test_db_connection()
    if not db_ok:
        logger.warning(
            "AppScale started without an active MySQL connection. "
            "Database-backed endpoints will return 503 until MySQL is available."
        )
    yield
    logger.info("Shutting down AppScale API.")


app = FastAPI(
    title="AppScale API",
    description="Application Growth, Performance Simulation and Improvement Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to AppScale API",
        "tagline": "Predict Growth. Simulate Performance. Improve Applications.",
        "status": "Running",
        "version": "1.0.0",
    }


@app.get("/health")
def health_check():
    db_status = get_db_status()
    return {
        "status": "healthy" if db_status["connected"] else "degraded",
        "api": "online",
        "database": db_status,
    }


# Register all API routers (no duplicates)
app.include_router(auth_router)
app.include_router(applications_router)
app.include_router(analysis_router)
app.include_router(discovery_router)
app.include_router(comparison_router)
app.include_router(recommendations_router)
app.include_router(simulation_router)
app.include_router(monitoring_router)
app.include_router(reports_router)
