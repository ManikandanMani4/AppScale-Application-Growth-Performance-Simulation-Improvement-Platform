import re
from app.ai_engine.feature_classifier import classify_feature

FEATURE_SIGNALS: dict[str, list[str]] = {
    "User Authentication": ["login", "register", "signup", "jwt", "oauth", "auth", "password", "bcrypt"],
    "Role-Based Access Control": ["rbac", "role", "permission", "admin", "authorization"],
    "REST API": ["@router.", "@app.", "express", "api/", "endpoint", "swagger", "openapi"],
    "Database Integration": ["mysql", "postgresql", "postgres", "mongodb", "sqlite", "sqlalchemy", "prisma", "mongoose"],
    "Caching": ["redis", "memcached", "cache", "lru_cache"],
    "File Uploads": ["uploadfile", "multipart", "multer", "s3", "blob", "file upload"],
    "Analytics & Charts": ["recharts", "chart.js", "analytics", "dashboard", "metrics", "matplotlib", "plotly"],
    "Notifications & Alerts": ["notification", "email", "smtp", "sms", "alert", "webhook", "push"],
    "Payments & Billing": ["stripe", "razorpay", "paypal", "payment", "checkout", "billing", "subscription"],
    "Search & Filtering": ["search", "filter", "elasticsearch", "faiss", "query", "autocomplete"],
    "AI / Machine Learning": ["tensorflow", "pytorch", "sklearn", "transformer", "embedding", "openai", "gemini", "predict", "recommendation"],
    "Real-Time Updates": ["websocket", "socket.io", "sse", "live monitoring", "stream"],
    "Report Generation": ["report", "export", "csv", "pdf", "download"],
    "Containerization / DevOps": ["dockerfile", "docker-compose", "kubernetes", "ci/cd", "github actions"],
    "Automated Testing": ["pytest", "unittest", "jest", "vitest", "cypress", "playwright"],
}


def extract_features(
    text_corpus: str = "",
    file_paths: list[str] | None = None,
    technologies: list[str] | None = None,
) -> list[dict]:
    """Identify likely application features from static signals and metadata."""
    haystack_parts = [text_corpus.lower()]
    if file_paths:
        haystack_parts.append(" ".join(p.lower() for p in file_paths))
    if technologies:
        haystack_parts.append(" ".join(t.lower() for t in technologies))
    haystack = " ".join(haystack_parts)

    features: list[dict] = []
    for name, keywords in FEATURE_SIGNALS.items():
        matched = [
            kw for kw in keywords
            if re.search(rf"(?<![a-z0-9]){re.escape(kw)}(?![a-z0-9])", haystack)
        ]
        if matched:
            features.append({
                "name": name,
                "category": classify_feature(name),
                "evidence": matched[:4],
                "confidence": min(95, 55 + len(matched) * 12),
            })
    return sorted(features, key=lambda item: item["confidence"], reverse=True)
