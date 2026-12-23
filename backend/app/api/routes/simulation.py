
from datetime import datetime, timezone
from typing import Literal, Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from google.api_core.exceptions import GoogleAPICallError
from pydantic import BaseModel, Field

from app.auth.dependencies import get_current_user
from app.core.logging import get_logger
from app.database.firebase import get_firestore_db

from app.simulations.autoscaling import simulate_autoscaling
from app.simulations.capacity import simulate_capacity
from app.simulations.failure import FAILURE_SCENARIOS, simulate_failure
from app.simulations.growth import simulate_user_growth
from app.simulations.infrastructure_cost import simulate_infrastructure_cost
from app.simulations.performance import simulate_performance
from app.simulations.traffic import simulate_traffic


logger = get_logger("appscale.simulation")

router = APIRouter(
    prefix="/api/simulation",
    tags=["Simulations & Forecasting"],
)


# ============================================================
# FIRESTORE PERSISTENCE
# ============================================================

def _persist_run(
    user_id: str,
    application_id: Optional[str],
    simulation_type: str,
    label: str,
    inputs: dict,
    result: dict,
) -> Optional[str]:

    try:
        db = get_firestore_db()

        # Verify application ownership.
        if application_id is not None:
            app_doc = (
                db.collection("applications")
                .document(str(application_id))
                .get()
            )

            if not app_doc.exists:
                raise HTTPException(
                    status_code=404,
                    detail="Application not found",
                )

            application = app_doc.to_dict() or {}

            if str(application.get("user_id")) != str(user_id):
                raise HTTPException(
                    status_code=403,
                    detail="You do not have permission to access this application",
                )

        run_id = str(uuid4())

        record = {
            "id": run_id,
            "user_id": str(user_id),
            "application_id": (
                str(application_id)
                if application_id is not None
                else None
            ),
            "simulation_type": simulation_type,
            "label": label[:200],
            "input_json": inputs,
            "result_json": result,
            "created_at": datetime.now(timezone.utc),
        }

        db.collection("simulation_runs").document(run_id).set(record)

        return run_id

    except HTTPException:
        raise

    except GoogleAPICallError as error:
        logger.error(
            "Firestore simulation save failed: %s",
            error,
        )
        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )

    except Exception as error:
        logger.exception(
            "Unexpected simulation persistence error: %s",
            error,
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to save simulation",
        )


# ============================================================
# REQUEST SCHEMAS
# ============================================================

class GrowthInput(BaseModel):
    application_id: Optional[str] = None
    label: str = Field(default="Growth Forecast", max_length=200)
    current_users: int = Field(default=1000, ge=1, le=100_000_000)
    monthly_new_users: int = Field(default=200, ge=0, le=10_000_000)
    growth_rate_percent: float = Field(default=10, ge=0, le=200)
    months: int = Field(default=12, ge=1, le=60)
    save: bool = True


class TrafficInput(BaseModel):
    application_id: Optional[str] = None
    label: str = Field(default="Traffic Forecast", max_length=200)
    daily_visitors: int = Field(default=1000, ge=1, le=100_000_000)
    requests_per_user: int = Field(default=20, ge=1, le=10_000)
    monthly_growth_percent: float = Field(default=5, ge=0, le=200)
    days: int = Field(default=30, ge=1, le=365)
    peak_multiplier: float = Field(default=2.0, ge=1.0, le=20.0)
    save: bool = True


class CapacityInput(BaseModel):
    application_id: Optional[str] = None
    label: str = Field(default="Capacity Plan", max_length=200)
    users: int = Field(default=1000, ge=0, le=100_000_000)
    requests_per_user_day: int = Field(default=10, ge=0, le=100_000)
    peak_multiplier: float = Field(default=3.0, ge=1.0, le=20.0)
    cpu_per_request: float = Field(default=0.02, ge=0.0, le=10.0)
    ram_per_user_mb: float = Field(default=5.0, ge=0.0, le=4096.0)
    server_type: Literal["small", "medium", "large"] = "medium"
    storage_per_user_mb: float = Field(default=2.0, ge=0.0, le=10_000.0)
    save: bool = True


class PerformanceInput(BaseModel):
    application_id: Optional[str] = None
    label: str = Field(default="Performance Check", max_length=200)
    avg_response_ms: float = Field(default=250, ge=0, le=60_000)
    min_response_ms: float = Field(default=80, ge=0, le=60_000)
    max_response_ms: float = Field(default=900, ge=0, le=60_000)
    requests_60s: int = Field(default=1200, ge=0, le=100_000_000)
    failed_requests: int = Field(default=12, ge=0, le=100_000_000)
    cpu_percent: float = Field(default=55, ge=0, le=100)
    memory_percent: float = Field(default=62, ge=0, le=100)
    save: bool = True


class CostInput(BaseModel):
    application_id: Optional[str] = None
    label: str = Field(default="Cost Estimate", max_length=200)
    servers: int = Field(default=2, ge=0, le=10_000)
    server_price: float = Field(default=60, ge=0, le=100_000)
    database_price: float = Field(default=45, ge=0, le=100_000)
    storage_gb: float = Field(default=100, ge=0, le=10_000_000)
    storage_price_per_gb: float = Field(default=0.10, ge=0, le=100)
    bandwidth_gb: float = Field(default=200, ge=0, le=10_000_000)
    bandwidth_price_per_gb: float = Field(default=0.08, ge=0, le=100)
    additional_services: float = Field(default=25, ge=0, le=100_000)
    budget: float = Field(default=300, ge=0, le=10_000_000)
    plan: Literal["basic", "standard", "premium"] = "standard"
    save: bool = True


class AutoscalingInput(BaseModel):
    application_id: Optional[str] = None
    label: str = Field(default="Auto-Scaling Simulation", max_length=200)
    min_instances: int = Field(default=2, ge=1, le=500)
    max_instances: int = Field(default=10, ge=1, le=1000)
    base_rps: float = Field(default=150, ge=1, le=1_000_000)
    rps_per_instance: float = Field(default=100, ge=1, le=100_000)
    target_cpu_percent: float = Field(default=65, ge=10, le=95)
    scale_out_threshold: float = Field(default=75, ge=20, le=99)
    scale_in_threshold: float = Field(default=30, ge=5, le=80)
    hourly_cost_per_instance: float = Field(default=0.08, ge=0.01, le=100)
    save: bool = True


class FailureInput(BaseModel):
    application_id: Optional[str] = None
    label: str = Field(default="Failure Simulation", max_length=200)
    scenario: Literal[
        "single_node_crash",
        "database_outage",
        "traffic_spike_3x",
        "cache_failure",
        "zone_outage",
    ] = "single_node_crash"
    total_nodes: int = Field(default=3, ge=1, le=100)
    has_redundancy: bool = True
    has_failover: bool = True
    has_backups: bool = True
    normal_rps: float = Field(default=250, ge=1, le=1_000_000)
    rps_per_node: float = Field(default=150, ge=1, le=100_000)
    save: bool = True


class ScenarioCompareItem(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    users: int = Field(ge=1, le=100_000_000)
    requests_per_user_day: int = Field(default=15, ge=1, le=100_000)
    peak_multiplier: float = Field(default=2.5, ge=1.0, le=20.0)
    server_type: Literal["small", "medium", "large"] = "medium"


class ScenarioCompareInput(BaseModel):
    application_id: Optional[str] = None
    label: str = Field(default="Scenario Comparison", max_length=200)
    scenarios: list[ScenarioCompareItem] = Field(min_length=2, max_length=5)
    save: bool = True


# ============================================================
# 1. USER GROWTH PREDICTION
# ============================================================

@router.post("/growth")
def run_growth(
    data: GrowthInput,
    current_user: dict = Depends(get_current_user),
):
    result = simulate_user_growth(
        data.current_users,
        data.monthly_new_users,
        data.growth_rate_percent,
        data.months,
    )

    run_id = (
        _persist_run(
            current_user["id"],
            data.application_id,
            "growth",
            data.label,
            data.model_dump(),
            result,
        )
        if data.save
        else None
    )

    return {
        "simulation_id": run_id,
        "saved": run_id is not None,
        "result": result,
    }


# ============================================================
# 2. TRAFFIC SIMULATION
# ============================================================

@router.post("/traffic")
def run_traffic(
    data: TrafficInput,
    current_user: dict = Depends(get_current_user),
):
    result = simulate_traffic(
        data.daily_visitors,
        data.requests_per_user,
        data.monthly_growth_percent,
        data.days,
        data.peak_multiplier,
    )

    run_id = (
        _persist_run(
            current_user["id"],
            data.application_id,
            "traffic",
            data.label,
            data.model_dump(),
            result,
        )
        if data.save
        else None
    )

    return {
        "simulation_id": run_id,
        "saved": run_id is not None,
        "result": result,
    }


# ============================================================
# 3. SERVER CAPACITY
# ============================================================

@router.post("/capacity")
def run_capacity(
    data: CapacityInput,
    current_user: dict = Depends(get_current_user),
):
    result = simulate_capacity(
        data.users,
        data.requests_per_user_day,
        data.peak_multiplier,
        data.cpu_per_request,
        data.ram_per_user_mb,
        data.server_type,
        data.storage_per_user_mb,
    )

    run_id = (
        _persist_run(
            current_user["id"],
            data.application_id,
            "capacity",
            data.label,
            data.model_dump(),
            result,
        )
        if data.save
        else None
    )

    return {
        "simulation_id": run_id,
        "saved": run_id is not None,
        "result": result,
    }


# ============================================================
# 4. PERFORMANCE ANALYSIS
# ============================================================

@router.post("/performance")
def run_performance(
    data: PerformanceInput,
    current_user: dict = Depends(get_current_user),
):
    result = simulate_performance(
        data.avg_response_ms,
        data.min_response_ms,
        data.max_response_ms,
        data.requests_60s,
        data.failed_requests,
        data.cpu_percent,
        data.memory_percent,
    )

    run_id = (
        _persist_run(
            current_user["id"],
            data.application_id,
            "performance",
            data.label,
            data.model_dump(),
            result,
        )
        if data.save
        else None
    )

    return {
        "simulation_id": run_id,
        "saved": run_id is not None,
        "result": result,
    }


# ============================================================
# 5. COST ESTIMATION
# ============================================================

@router.post("/cost")
def run_cost(
    data: CostInput,
    current_user: dict = Depends(get_current_user),
):
    result = simulate_infrastructure_cost(
        data.servers,
        data.server_price,
        data.database_price,
        data.storage_gb,
        data.storage_price_per_gb,
        data.bandwidth_gb,
        data.bandwidth_price_per_gb,
        data.additional_services,
        data.budget,
        data.plan,
    )

    run_id = (
        _persist_run(
            current_user["id"],
            data.application_id,
            "cost",
            data.label,
            data.model_dump(),
            result,
        )
        if data.save
        else None
    )

    return {
        "simulation_id": run_id,
        "saved": run_id is not None,
        "result": result,
    }


# ============================================================
# 6. AUTO-SCALING SIMULATION
# ============================================================

@router.post("/autoscaling")
def run_autoscaling(
    data: AutoscalingInput,
    current_user: dict = Depends(get_current_user),
):
    if data.max_instances < data.min_instances:
        raise HTTPException(
            status_code=400,
            detail="max_instances must be >= min_instances",
        )

    result = simulate_autoscaling(
        data.min_instances,
        data.max_instances,
        data.base_rps,
        data.rps_per_instance,
        data.target_cpu_percent,
        data.scale_out_threshold,
        data.scale_in_threshold,
        data.hourly_cost_per_instance,
    )

    run_id = (
        _persist_run(
            current_user["id"],
            data.application_id,
            "autoscaling",
            data.label,
            data.model_dump(),
            result,
        )
        if data.save
        else None
    )

    return {
        "simulation_id": run_id,
        "saved": run_id is not None,
        "result": result,
    }


# ============================================================
# 7. FAILURE SIMULATION SCENARIOS
# ============================================================

@router.get("/failure/scenarios")
def list_failure_scenarios():
    return {
        "scenarios": [
            {"id": key, **value}
            for key, value in FAILURE_SCENARIOS.items()
        ]
    }


@router.post("/failure")
def run_failure(
    data: FailureInput,
    current_user: dict = Depends(get_current_user),
):
    result = simulate_failure(
        data.scenario,
        data.total_nodes,
        data.has_redundancy,
        data.has_failover,
        data.has_backups,
        data.normal_rps,
        data.rps_per_node,
    )

    run_id = (
        _persist_run(
            current_user["id"],
            data.application_id,
            "failure",
            data.label,
            data.model_dump(),
            result,
        )
        if data.save
        else None
    )

    return {
        "simulation_id": run_id,
        "saved": run_id is not None,
        "result": result,
    }


# ============================================================
# 8. SCENARIO COMPARISON
# ============================================================

@router.post("/scenarios")
def compare_scenarios(
    data: ScenarioCompareInput,
    current_user: dict = Depends(get_current_user),
):
    outcomes = []

    for scenario in data.scenarios:
        capacity = simulate_capacity(
            users=scenario.users,
            requests_per_user_day=scenario.requests_per_user_day,
            peak_multiplier=scenario.peak_multiplier,
            cpu_per_request=0.02,
            ram_per_user_mb=5.0,
            server_type=scenario.server_type,
            storage_per_user_mb=2.0,
        )

        cost = simulate_infrastructure_cost(
            servers=capacity["required_servers"],
            server_price=capacity["server_tier"]["price"],
            database_price=45,
            storage_gb=capacity["estimated_storage_gb"],
            storage_price_per_gb=0.10,
            bandwidth_gb=max(50, round(scenario.users * 0.25)),
            bandwidth_price_per_gb=0.08,
            additional_services=25,
            budget=1000,
            plan="standard",
        )

        outcomes.append({
            "name": scenario.name,
            "users": scenario.users,
            "server_type": scenario.server_type,
            "peak_rps": capacity["peak_rps"],
            "required_servers": capacity["required_servers"],
            "estimated_cpu_cores": capacity["estimated_cpu_cores"],
            "estimated_ram_gb": capacity["estimated_ram_gb"],
            "cpu_utilization_percent": capacity["cpu_utilization_percent"],
            "ram_utilization_percent": capacity["ram_utilization_percent"],
            "monthly_cost": cost["monthly_total"],
            "yearly_cost": cost["yearly_total"],
        })

    result = {"scenarios": outcomes}

    run_id = (
        _persist_run(
            current_user["id"],
            data.application_id,
            "scenario_comparison",
            data.label,
            data.model_dump(),
            result,
        )
        if data.save
        else None
    )

    return {
        "simulation_id": run_id,
        "saved": run_id is not None,
        "result": result,
    }


# ============================================================
# 9. SIMULATION HISTORY
# ============================================================

@router.get("/history")
def get_simulation_history(
    simulation_type: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    try:
        db = get_firestore_db()
        user_id = str(current_user["id"])

        documents = (
            db.collection("simulation_runs")
            .where("user_id", "==", user_id)
            .stream()
        )

        rows = []

        for document in documents:
            record = document.to_dict() or {}
            record["id"] = document.id

            if (
                simulation_type
                and record.get("simulation_type") != simulation_type
            ):
                continue

            created_at = record.get("created_at")

            if created_at is not None:
                record["created_at"] = (
                    created_at.isoformat()
                    if hasattr(created_at, "isoformat")
                    else str(created_at)
                )

            rows.append(record)

        rows.sort(
            key=lambda item: item.get("created_at", ""),
            reverse=True,
        )

        limit = 50 if simulation_type else 80

        return {
            "history": rows[:limit],
        }

    except GoogleAPICallError as error:
        logger.error(
            "Failed to fetch simulation history: %s",
            error,
        )
        raise HTTPException(
            status_code=503,
            detail="Firestore is currently unavailable",
        )

    except Exception as error:
        logger.exception(
            "Failed to fetch simulation history: %s",
            error,
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to load simulation history",
        )
