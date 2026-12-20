import math

SERVER_TIERS = {
    "small": {"name": "Small Server", "cpu": 2, "ram": 4, "capacity": 100, "price": 25, "storage_gb": 50},
    "medium": {"name": "Medium Server", "cpu": 4, "ram": 8, "capacity": 250, "price": 60, "storage_gb": 120},
    "large": {"name": "Large Server", "cpu": 8, "ram": 16, "capacity": 500, "price": 120, "storage_gb": 250},
}


def simulate_capacity(
    users: int,
    requests_per_user_day: int,
    peak_multiplier: float,
    cpu_per_request: float,
    ram_per_user_mb: float,
    server_type: str = "medium",
    storage_per_user_mb: float = 2.0,
) -> dict:
    tier = SERVER_TIERS.get(server_type, SERVER_TIERS["medium"])

    average_rps = (users * requests_per_user_day) / 86400.0
    peak_rps = average_rps * peak_multiplier

    estimated_cpu_cores = math.ceil(peak_rps * cpu_per_request) if peak_rps > 0 else 1
    estimated_ram_gb = math.ceil((users * ram_per_user_mb) / 1024.0) if users > 0 else 1
    estimated_storage_gb = math.ceil((users * storage_per_user_mb) / 1024.0) + 20

    cpu_servers = math.ceil(estimated_cpu_cores / max(1.0, tier["cpu"] * 0.7))
    ram_servers = math.ceil(estimated_ram_gb / max(1.0, tier["ram"] * 0.7))
    traffic_servers = math.ceil(peak_rps / max(1.0, tier["capacity"]))

    required_servers = max(1, cpu_servers, ram_servers, traffic_servers)
    cpu_util = round((estimated_cpu_cores / (required_servers * tier["cpu"])) * 100.0, 1)
    ram_util = round((estimated_ram_gb / (required_servers * tier["ram"])) * 100.0, 1)

    return {
        "server_tier": tier,
        "average_rps": round(average_rps, 2),
        "peak_rps": round(peak_rps, 2),
        "estimated_cpu_cores": estimated_cpu_cores,
        "estimated_ram_gb": estimated_ram_gb,
        "estimated_storage_gb": estimated_storage_gb,
        "required_servers": required_servers,
        "cpu_utilization_percent": cpu_util,
        "ram_utilization_percent": ram_util,
        "estimated_monthly_server_cost": required_servers * tier["price"],
        "warning": cpu_util >= 85 or ram_util >= 85,
        "model": "70% target headroom capacity sizing",
    }
