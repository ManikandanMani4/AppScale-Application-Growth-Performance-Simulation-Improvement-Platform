def summarize_metrics(metrics: list[dict]) -> dict:
    if not metrics:
        return {
            "count": 0,
            "avg_cpu_percent": 0.0,
            "avg_memory_percent": 0.0,
            "avg_response_time_ms": 0.0,
            "avg_requests_per_sec": 0.0,
            "avg_error_rate_percent": 0.0,
        }

    count = len(metrics)
    return {
        "count": count,
        "avg_cpu_percent": round(sum(float(m.get("cpu_percent", 0)) for m in metrics) / count, 1),
        "avg_memory_percent": round(sum(float(m.get("memory_percent", 0)) for m in metrics) / count, 1),
        "avg_response_time_ms": round(sum(float(m.get("response_time_ms", 0)) for m in metrics) / count, 1),
        "avg_requests_per_sec": round(sum(float(m.get("requests_per_sec", 0)) for m in metrics) / count, 2),
        "avg_error_rate_percent": round(sum(float(m.get("error_rate_percent", 0)) for m in metrics) / count, 2),
    }
