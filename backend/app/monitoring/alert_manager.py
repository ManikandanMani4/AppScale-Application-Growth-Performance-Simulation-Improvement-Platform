def evaluate_metric_alerts(metric: dict) -> list[dict]:
    alerts = []
    cpu = float(metric.get("cpu_percent", 0))
    mem = float(metric.get("memory_percent", 0))
    resp = float(metric.get("response_time_ms", 0))
    err = float(metric.get("error_rate_percent", 0))

    if cpu >= 85:
        alerts.append({"level": "critical", "metric": "CPU", "message": f"CPU usage at {cpu:.1f}% (>= 85%)"})
    elif cpu >= 70:
        alerts.append({"level": "warning", "metric": "CPU", "message": f"CPU usage elevated at {cpu:.1f}%"})

    if mem >= 85:
        alerts.append({"level": "critical", "metric": "Memory", "message": f"Memory usage at {mem:.1f}% (>= 85%)"})
    elif mem >= 75:
        alerts.append({"level": "warning", "metric": "Memory", "message": f"Memory usage elevated at {mem:.1f}%"})

    if resp >= 1000:
        alerts.append({"level": "critical", "metric": "Response Time", "message": f"Latency critical at {resp:.0f} ms"})
    elif resp >= 500:
        alerts.append({"level": "warning", "metric": "Response Time", "message": f"Latency elevated at {resp:.0f} ms"})

    if err >= 5:
        alerts.append({"level": "critical", "metric": "Error Rate", "message": f"Error rate critical at {err:.2f}%"})
    elif err >= 2:
        alerts.append({"level": "warning", "metric": "Error Rate", "message": f"Error rate elevated at {err:.2f}%"})

    return alerts
