def simulate_performance(
    avg_response_ms: float,
    min_response_ms: float,
    max_response_ms: float,
    requests_60s: int,
    failed_requests: int,
    cpu_percent: float,
    memory_percent: float,
) -> dict:
    total_errors = min(requests_60s, max(0, failed_requests))
    error_rate = (total_errors / requests_60s * 100.0) if requests_60s > 0 else 0.0
    throughput = requests_60s / 60.0

    response_score = max(0.0, 100.0 - (avg_response_ms / 1000.0) * 100.0)
    error_score = max(0.0, 100.0 - error_rate * 20.0)
    cpu_score = max(0.0, 100.0 - cpu_percent)
    memory_score = max(0.0, 100.0 - memory_percent)

    score = round(
        response_score * 0.35 + error_score * 0.25 + cpu_score * 0.20 + memory_score * 0.20
    )

    bottlenecks = []
    recommendations = []

    if avg_response_ms > 500:
        bottlenecks.append("High average response time (> 500 ms)")
        recommendations.append({"title": "Improve API response time", "description": "Profile slow database queries, add caching, and review N+1 requests.", "priority": "High"})
    if max_response_ms > 1500:
        bottlenecks.append("Slow peak response time (> 1500 ms)")
    if error_rate > 2:
        bottlenecks.append("Elevated error rate (> 2%)")
        recommendations.append({"title": "Investigate failed requests", "description": "Inspect server exception logs, timeouts, and downstream dependencies.", "priority": "High"})
    if cpu_percent > 80:
        bottlenecks.append("High CPU utilization (> 80%)")
        recommendations.append({"title": "Scale or optimize CPU workloads", "description": "Offload heavy jobs to background queues and configure auto-scaling.", "priority": "High"})
    if memory_percent > 85:
        bottlenecks.append("High memory utilization (> 85%)")
        recommendations.append({"title": "Reduce memory footprint", "description": "Inspect cache eviction, large payload buffering, and memory leaks.", "priority": "High"})
    if min_response_ms > avg_response_ms or avg_response_ms > max_response_ms:
        bottlenecks.append("Response time inputs are inconsistent (min <= avg <= max)")

    if not recommendations:
        recommendations.append({"title": "Maintain observability", "description": "Entered metrics remain within configured warning thresholds.", "priority": "Normal"})

    label = (
        "Excellent" if score >= 85
        else "Good" if score >= 70
        else "Needs Improvement" if score >= 50
        else "Poor"
    )

    return {
        "score": score,
        "label": label,
        "error_rate_percent": round(error_rate, 2),
        "throughput_rps": round(throughput, 2),
        "bottlenecks": bottlenecks,
        "recommendations": recommendations,
        "trend": [
            {"time": "09:00", "response": round(min_response_ms, 1)},
            {"time": "10:00", "response": round(avg_response_ms * 0.85, 1)},
            {"time": "11:00", "response": round(avg_response_ms, 1)},
            {"time": "12:00", "response": round(max_response_ms * 0.7, 1)},
            {"time": "13:00", "response": round(avg_response_ms * 1.1, 1)},
            {"time": "14:00", "response": round(max_response_ms, 1)},
            {"time": "15:00", "response": round(avg_response_ms * 0.9, 1)},
        ],
    }
