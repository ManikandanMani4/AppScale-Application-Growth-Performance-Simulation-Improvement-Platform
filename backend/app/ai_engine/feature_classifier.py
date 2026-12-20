CATEGORY_RULES: dict[str, list[str]] = {
    "Security": ["auth", "login", "rbac", "role", "security", "oauth", "jwt", "encryption", "permission", "ssl"],
    "Analytics & AI": ["analytics", "chart", "dashboard", "ai", "ml", "machine learning", "predict", "recommend", "embedding", "report"],
    "Performance & Scale": ["cache", "redis", "scaling", "autoscal", "queue", "cdn", "load balanc", "real-time", "websocket"],
    "Data & Storage": ["database", "mysql", "postgres", "mongo", "sql", "upload", "storage", "backup", "search"],
    "Monetization": ["payment", "billing", "subscription", "stripe", "checkout", "pricing"],
    "Communication": ["notification", "email", "sms", "chat", "alert", "webhook"],
    "DevOps & Quality": ["docker", "ci/cd", "test", "monitoring", "logging", "deployment", "kubernetes"],
    "Core Functionality": ["api", "rest", "crud", "profile", "settings", "mobile", "workflow"],
}


def classify_feature(feature_name: str) -> str:
    lowered = feature_name.lower()
    for category, keywords in CATEGORY_RULES.items():
        if any(kw in lowered for kw in keywords):
            return category
    return "General"
