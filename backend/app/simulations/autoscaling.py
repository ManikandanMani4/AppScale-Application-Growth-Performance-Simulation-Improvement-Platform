import math


def simulate_autoscaling(
    min_instances: int,
    max_instances: int,
    base_rps: float,
    rps_per_instance: float,
    target_cpu_percent: float,
    scale_out_threshold: float,
    scale_in_threshold: float,
    hourly_cost_per_instance: float = 0.08,
    traffic_profile: list[float] | None = None,
) -> dict:
    """Simulate hourly auto-scaling behavior across a 24-hour traffic cycle."""
    # Default realistic diurnal load multiplier curve (24 hours)
    multipliers = traffic_profile or [
        0.4, 0.35, 0.3, 0.3, 0.4, 0.6, 0.85, 1.1,
        1.35, 1.6, 1.8, 1.9, 1.75, 1.65, 1.85, 2.1,
        2.3, 2.0, 1.7, 1.4, 1.15, 0.9, 0.65, 0.5,
    ]

    instances = max(1, min_instances)
    timeline = []
    scale_out_events = 0
    scale_in_events = 0
    total_instance_hours = 0

    for hour, mult in enumerate(multipliers):
        current_rps = round(base_rps * mult, 1)
        capacity_rps = max(1.0, instances * rps_per_instance)
        cpu_est = round(min(100.0, (current_rps / capacity_rps) * target_cpu_percent * 1.15), 1)
        action = "hold"

        if cpu_est >= scale_out_threshold and instances < max_instances:
            needed = math.ceil((current_rps / max(1.0, rps_per_instance)) * (target_cpu_percent / max(1.0, scale_out_threshold)))
            next_instances = min(max_instances, max(instances + 1, needed))
            if next_instances > instances:
                instances = next_instances
                action = "scale_out"
                scale_out_events += 1
        elif cpu_est <= scale_in_threshold and instances > min_instances:
            next_instances = max(min_instances, instances - 1)
            if next_instances < instances:
                instances = next_instances
                action = "scale_in"
                scale_in_events += 1

        new_capacity = max(1.0, instances * rps_per_instance)
        post_cpu = round(min(100.0, (current_rps / new_capacity) * target_cpu_percent * 1.15), 1)
        total_instance_hours += instances

        timeline.append({
            "hour": f"{hour:02d}:00",
            "rps": current_rps,
            "instances": instances,
            "cpu_before": cpu_est,
            "cpu_after": post_cpu,
            "action": action,
        })

    estimated_daily_cost = round(total_instance_hours * hourly_cost_per_instance, 2)
    static_max_daily_cost = round(max_instances * len(multipliers) * hourly_cost_per_instance, 2)
    savings_pct = round(
        ((static_max_daily_cost - estimated_daily_cost) / max(0.01, static_max_daily_cost)) * 100.0, 1
    )

    return {
        "timeline": timeline,
        "summary": {
            "min_instances": min_instances,
            "max_instances": max_instances,
            "peak_instances_used": max(p["instances"] for p in timeline),
            "scale_out_events": scale_out_events,
            "scale_in_events": scale_in_events,
            "total_instance_hours": total_instance_hours,
            "estimated_daily_cost": estimated_daily_cost,
            "estimated_monthly_cost": round(estimated_daily_cost * 30.0, 2),
            "savings_vs_static_max_percent": savings_pct,
        },
        "model": "Threshold-based horizontal auto-scaling simulation (no live infrastructure changes)",
    }
