FAILURE_SCENARIOS = {
    "single_node_crash": {
        "label": "Single Server Crash",
        "capacity_loss_factor": 1.0,
        "base_recovery_seconds": 45,
        "description": "One application server node stops responding unexpectedly.",
    },
    "database_outage": {
        "label": "Primary Database Outage",
        "capacity_loss_factor": 0.9,
        "base_recovery_seconds": 180,
        "description": "Primary database becomes unreachable until failover completes.",
    },
    "traffic_spike_3x": {
        "label": "Unexpected 3x Traffic Surge",
        "capacity_loss_factor": 0.65,
        "base_recovery_seconds": 90,
        "description": "Sudden surge pushes load to 3x normal baseline.",
    },
    "cache_failure": {
        "label": "Cache Layer Failure",
        "capacity_loss_factor": 0.4,
        "base_recovery_seconds": 60,
        "description": "In-memory cache becomes unavailable, forcing traffic to the database.",
    },
    "zone_outage": {
        "label": "Availability Zone Outage",
        "capacity_loss_factor": 0.5,
        "base_recovery_seconds": 240,
        "description": "An entire availability zone loses connectivity.",
    },
}


def simulate_failure(
    scenario: str,
    total_nodes: int,
    has_redundancy: bool,
    has_failover: bool,
    has_backups: bool,
    normal_rps: float,
    rps_per_node: float,
) -> dict:
    """Analytical resilience & failure impact simulation. Never tests external systems."""
    cfg = FAILURE_SCENARIOS.get(scenario, FAILURE_SCENARIOS["single_node_crash"])

    if scenario == "single_node_crash":
        surviving_nodes = max(0, total_nodes - 1)
    elif scenario == "zone_outage":
        surviving_nodes = total_nodes // 2 if has_redundancy else 0
    else:
        surviving_nodes = total_nodes

    surviving_capacity = surviving_nodes * rps_per_node
    effective_rps = normal_rps * (3.0 if scenario == "traffic_spike_3x" else 1.0)
    if scenario == "database_outage" and not has_failover:
        surviving_capacity = 0.0
    elif scenario == "cache_failure":
        surviving_capacity *= 0.6

    service_ratio = min(1.0, surviving_capacity / max(1.0, effective_rps))
    estimated_availability = round(service_ratio * 100.0, 1)

    recovery_seconds = cfg["base_recovery_seconds"]
    if has_failover:
        recovery_seconds = round(recovery_seconds * 0.4)
    if has_redundancy:
        recovery_seconds = round(recovery_seconds * 0.75)

    resilience_score = round(
        estimated_availability * 0.5
        + (20 if has_redundancy else 0)
        + (15 if has_failover else 0)
        + (15 if has_backups else 0)
    )

    recommendations = []
    if not has_redundancy:
        recommendations.append("Deploy across at least 2 nodes / availability zones to avoid single points of failure.")
    if not has_failover:
        recommendations.append("Configure automated health checks and database/service failover.")
    if not has_backups:
        recommendations.append("Enable automated off-site backups and test restore procedures regularly.")
    if service_ratio < 0.8:
        recommendations.append("Increase baseline capacity headroom so surviving nodes absorb traffic during incidents.")
    if not recommendations:
        recommendations.append("Current redundancy settings keep projected resilience strong for this scenario.")

    return {
        "scenario": scenario,
        "scenario_label": cfg["label"],
        "description": cfg["description"],
        "total_nodes": total_nodes,
        "surviving_nodes": surviving_nodes,
        "effective_rps": round(effective_rps, 1),
        "surviving_capacity_rps": round(surviving_capacity, 1),
        "estimated_availability_percent": estimated_availability,
        "estimated_recovery_seconds": recovery_seconds,
        "resilience_score": min(100, resilience_score),
        "status": "Resilient" if resilience_score >= 75 else "At Risk" if resilience_score >= 45 else "Critical",
        "recommendations": recommendations,
        "disclaimer": "Analytical simulation only — no external systems were probed or disrupted.",
    }
