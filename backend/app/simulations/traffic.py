import math


def simulate_traffic(
    daily_visitors: int,
    requests_per_user: int,
    monthly_growth_percent: float,
    days: int,
    peak_multiplier: float,
) -> dict:
    series = []
    for day in range(days + 1):
        growth_factor = math.pow(1.0 + monthly_growth_percent / 100.0, day / 30.0)
        visitors = daily_visitors * growth_factor
        requests_count = visitors * requests_per_user
        series.append({
            "day": "Today" if day == 0 else f"Day {day}",
            "visitors": round(visitors),
            "requests": round(requests_count),
            "low": round(requests_count * 0.7),
            "expected": round(requests_count),
            "peak": round(requests_count * peak_multiplier),
        })

    last = series[-1]
    avg_daily_requests = daily_visitors * requests_per_user
    avg_rps = round(last["expected"] / 86400.0, 2)
    peak_rps = math.ceil(last["peak"] / 3600.0)

    return {
        "series": series,
        "summary": {
            "initial_daily_visitors": daily_visitors,
            "final_daily_visitors": last["visitors"],
            "initial_daily_requests": avg_daily_requests,
            "final_expected_requests": last["expected"],
            "final_low_requests": last["low"],
            "final_peak_requests": last["peak"],
            "average_rps": avg_rps,
            "estimated_peak_rps": peak_rps,
            "days": days,
            "peak_multiplier": peak_multiplier,
        },
        "model": "Compound growth traffic projection (peak distributed across 1-hour burst window)",
    }
