def generate_improvement_recommendations(
    app_name: str = "Your Application",
    technologies: list[str] | None = None,
    missing_features: list[str] | None = None,
    security_indicators: list[dict] | None = None,
    performance_metrics: dict | None = None,
) -> list[dict]:
    """Generate prioritized, actionable recommendations based on real inputs and findings."""
    tech_lower = {t.strip().lower() for t in (technologies or []) if t}
    recommendations: list[dict] = []

    def add(title, category, priority, effort, description, benefit, source="rule_engine"):
        recommendations.append({
            "title": title,
            "category": category,
            "priority": priority,
            "effort": effort,
            "description": description,
            "benefit": benefit,
            "status": "pending",
            "source": source,
        })

    # Security findings from static analysis
    warnings = [s for s in (security_indicators or []) if s.get("severity") == "warning"]
    for finding in warnings[:4]:
        add(
            f"Address: {finding.get('indicator', 'Security Warning')}",
            "Security",
            "High",
            "Medium",
            f"Detected in {finding.get('file', app_name)}. Review and remediate before production deployment.",
            "Reduces attack surface and protects sensitive user data.",
            source="static_analysis",
        )

    # Missing competitor features
    for feat in (missing_features or [])[:4]:
        add(
            f"Consider adding {feat}",
            "Usability",
            "Medium",
            "Medium",
            f"Similar applications frequently provide '{feat}'. Evaluating this capability can close feature gaps.",
            "Improves competitiveness and user satisfaction.",
            source="feature_comparison",
        )

    # Performance metrics driven recommendations
    if performance_metrics:
        avg_ms = float(performance_metrics.get("avg_response_ms", 0) or 0)
        err_rate = float(performance_metrics.get("error_rate", 0) or 0)
        cpu = float(performance_metrics.get("cpu_percent", 0) or 0)
        mem = float(performance_metrics.get("memory_percent", 0) or 0)
        if avg_ms > 500:
            add(
                "Optimize API Response Latency",
                "Performance",
                "High",
                "Medium",
                f"Average response time ({avg_ms:.0f} ms) exceeds the 500 ms target. Add query indexing, caching, and async I/O.",
                "Faster user experience and higher concurrent capacity.",
                source="performance_analysis",
            )
        if err_rate > 2:
            add(
                "Investigate Elevated Error Rate",
                "Maintainability",
                "High",
                "Medium",
                f"Error rate ({err_rate:.2f}%) exceeds 2%. Add structured error logging, retries, and root-cause monitoring.",
                "Improves reliability and user trust.",
                source="performance_analysis",
            )
        if cpu > 80:
            add(
                "Reduce CPU Bottlenecks & Enable Horizontal Scaling",
                "Scalability",
                "High",
                "High",
                f"CPU usage ({cpu:.1f}%) is near saturation. Profile hotspots and configure auto-scaling rules.",
                "Prevents slowdowns during traffic spikes.",
                source="performance_analysis",
            )
        if mem > 85:
            add(
                "Optimize Memory Allocation",
                "Performance",
                "High",
                "Medium",
                f"Memory usage ({mem:.1f}%) exceeds 85%. Check caching bounds, streaming uploads, and object retention.",
                "Reduces out-of-memory crash risk.",
                source="performance_analysis",
            )

    # Stack-aware baseline recommendations
    if "redis" not in tech_lower:
        add(
            "Introduce Response & Session Caching",
            "Performance",
            "High",
            "Medium",
            f"No caching layer was listed for {app_name}. Caching frequently accessed queries (e.g., Redis) cuts database load.",
            "Lower latency and reduced database infrastructure cost.",
        )

    if not any(t in tech_lower for t in ("docker", "docker compose", "kubernetes")):
        add(
            "Containerize Deployment Pipeline",
            "Scalability",
            "Medium",
            "Medium",
            "Package frontend, backend, and database configuration with Docker for reproducible deployments.",
            "Faster scaling, easier onboarding, and reliable cloud portability.",
        )

    if not any(t in tech_lower for t in ("pytest", "jest", "vitest", "cypress")):
        add(
            "Add Automated API & UI Regression Tests",
            "Maintainability",
            "Medium",
            "Medium",
            "Establish unit and integration tests for authentication, database CRUD, and core simulation endpoints.",
            "Catches regressions early and lowers maintenance cost.",
        )

    add(
        "Enforce Strict Auth, Validation & Secret Hygiene",
        "Security",
        "High",
        "Low",
        "Audit JWT expiration, input size limits, CORS origins, and environment secret rotation across services.",
        "Protects accounts and ensures production security readiness.",
    )

    add(
        "Implement Structured Observability & Alerts",
        "Scalability",
        "Low",
        "Medium",
        "Track p95 latency, throughput, error rates, and DB pool saturation with automated threshold alerts.",
        "Faster incident detection and data-driven capacity planning.",
    )

    priority_rank = {"High": 0, "Medium": 1, "Low": 2}
    recommendations.sort(key=lambda r: priority_rank.get(r["priority"], 3))
    return recommendations
