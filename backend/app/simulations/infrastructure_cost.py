PLAN_MULTIPLIERS = {
    "basic": {"name": "Basic", "multiplier": 0.8},
    "standard": {"name": "Standard", "multiplier": 1.0},
    "premium": {"name": "Premium", "multiplier": 1.5},
}


def simulate_infrastructure_cost(
    servers: int,
    server_price: float,
    database_price: float,
    storage_gb: float,
    storage_price_per_gb: float,
    bandwidth_gb: float,
    bandwidth_price_per_gb: float,
    additional_services: float,
    budget: float,
    plan: str = "standard",
) -> dict:
    def _calc(mult: float) -> dict:
        compute = servers * server_price * mult
        database = database_price * mult
        storage_cost = storage_gb * storage_price_per_gb
        bandwidth_cost = bandwidth_gb * bandwidth_price_per_gb
        services = additional_services
        total = compute + database + storage_cost + bandwidth_cost + services
        return {
            "compute": round(compute, 2),
            "database": round(database, 2),
            "storage": round(storage_cost, 2),
            "bandwidth": round(bandwidth_cost, 2),
            "services": round(services, 2),
            "total": round(total, 2),
        }

    selected_plan = PLAN_MULTIPLIERS.get(plan, PLAN_MULTIPLIERS["standard"])
    breakdown = _calc(selected_plan["multiplier"])
    yearly = round(breakdown["total"] * 12.0, 2)
    difference = round(budget - breakdown["total"], 2)
    budget_used_pct = round((breakdown["total"] / budget * 100.0) if budget > 0 else 0.0, 1)

    # Accurately scale ONLY compute & database across plan tiers (fixes frontend bug!)
    comparison = [
        {"name": cfg["name"], "plan": key, "monthly_cost": _calc(cfg["multiplier"])["total"]}
        for key, cfg in PLAN_MULTIPLIERS.items()
    ]

    return {
        "selected_plan": plan,
        "breakdown": breakdown,
        "monthly_total": breakdown["total"],
        "yearly_total": yearly,
        "budget": round(budget, 2),
        "budget_difference": difference,
        "budget_used_percent": budget_used_pct,
        "over_budget": budget > 0 and breakdown["total"] > budget,
        "plan_comparison": comparison,
        "currency": "USD",
    }
