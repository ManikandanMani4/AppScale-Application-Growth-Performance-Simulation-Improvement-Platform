def simulate_user_growth(
    current_users: int,
    monthly_new_users: int,
    growth_rate_percent: float,
    months: int,
) -> dict:
    conservative = float(current_users)
    realistic = float(current_users)
    optimistic = float(current_users)
    series = []

    for month in range(months + 1):
        if month > 0:
            conservative = (
                conservative * (1 + max(0.0, growth_rate_percent - 5.0) / 100.0)
                + monthly_new_users * 0.7
            )
            realistic = realistic * (1 + growth_rate_percent / 100.0) + monthly_new_users
            optimistic = (
                optimistic * (1 + (growth_rate_percent + 5.0) / 100.0)
                + monthly_new_users * 1.3
            )
        series.append({
            "month": "Now" if month == 0 else f"Month {month}",
            "Conservative": round(conservative),
            "Realistic": round(realistic),
            "Optimistic": round(optimistic),
        })

    final = series[-1]
    growth_pct = round(
        ((final["Realistic"] - current_users) / max(1, current_users)) * 100.0, 1
    )
    return {
        "series": series,
        "summary": {
            "current_users": current_users,
            "conservative_final": final["Conservative"],
            "realistic_final": final["Realistic"],
            "optimistic_final": final["Optimistic"],
            "expected_growth_percent": growth_pct,
            "months": months,
        },
        "model": "Deterministic compound + linear acquisition forecast",
    }
