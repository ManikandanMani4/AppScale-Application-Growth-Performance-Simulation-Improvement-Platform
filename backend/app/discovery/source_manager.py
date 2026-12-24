
"""Provider-independent application discovery orchestration."""

from __future__ import annotations

import re
from typing import Any
from urllib.parse import urlparse

from app.ai_engine.application_matcher import match_similar_applications
from app.discovery.tavily_source import get_search_provider
from app.services.github_service import search_github_repositories


FEATURE_PATTERNS = {
    "Authentication": (
        r"\bauthentication\b", r"\blogin\b", r"\bsign in\b",
        r"\brole-based access\b",
    ),
    "Vendor Management": (
        r"\bvendor management\b", r"\bvendor coordination\b",
        r"\bvendor directory\b",
    ),
    "Budget Management": (
        r"\bbudget management\b", r"\bbudget tracking\b",
        r"\bbudget planner\b",
    ),
    "Event Management": (
        r"\bevent management\b", r"\bevent scheduling\b",
        r"\bevent itinerary\b",
    ),
    "Attendee Management": (
        r"\battendee management\b", r"\bguest list\b",
        r"\brsvp\b", r"\bguest management\b",
    ),
    "Payment Processing": (
        r"\bpayment processing\b", r"\bonline payments\b",
        r"\bpayment tracking\b", r"\binvoicing\b",
    ),
    "Notifications": (
        r"\bnotifications?\b", r"\breminders?\b",
        r"\bnotification alerts?\b",
    ),
    "Analytics": (
        r"\banalytics\b", r"\breports and analytics\b",
        r"\binsights dashboard\b",
    ),
    "AI Assistance": (
        r"\bai assistant\b", r"\bartificial intelligence\b",
        r"\bai-powered\b",
    ),
    "Task Management": (
        r"\btask management\b", r"\bchecklists?\b",
        r"\bto-do lists?\b",
    ),
    "Customer Management": (
        r"\bcustomer management\b", r"\bclient management\b",
        r"\bcrm\b",
    ),
    "Collaboration": (
        r"\bcollaboration\b", r"\bteam collaboration\b",
        r"\bshared workspace\b",
    ),
}

TECHNOLOGY_PATTERNS = {
    "Python": r"\bpython\b",
    "JavaScript": r"\bjavascript\b",
    "TypeScript": r"\btypescript\b",
    "Java": r"\bjava\b",
    "C#": r"\bc#\b",
    "PHP": r"\bphp\b",
    "Ruby": r"\bruby\b",
    "Go": r"\bgolang\b|\bgo language\b",
    "Rust": r"\brust\b",
    "React": r"\breact(?:\.js)?\b",
    "Angular": r"\bangular\b",
    "Vue": r"\bvue(?:\.js)?\b",
    "Node.js": r"\bnode\.js\b|\bnodejs\b",
    "Django": r"\bdjango\b",
    "Flask": r"\bflask\b",
    "FastAPI": r"\bfastapi\b",
    "Streamlit": r"\bstreamlit\b",
    "Flutter": r"\bflutter\b",
    "Firebase": r"\bfirebase\b",
    "MySQL": r"\bmysql\b",
    "PostgreSQL": r"\bpostgresql\b|\bpostgres\b",
    "SQLite": r"\bsqlite\b",
    "MongoDB": r"\bmongodb\b",
    "Redis": r"\bredis\b",
    "AWS": r"\baws\b|\bamazon web services\b",
    "Azure": r"\bmicrosoft azure\b|\bazure cloud\b",
    "Docker": r"\bdocker\b",
    "Kubernetes": r"\bkubernetes\b",
}

EDITORIAL_TITLE_PATTERNS = (
    r"\bbest\b",
    r"\btop\s+\d+\b",
    r"\bversus\b",
    r"\bvs\.?\b",
    r"\bcomparison\b",
    r"\bbuyer's guide\b",
    r"\breviews?\b",
    r"\bhow to\b",
    r"\bcomplete guide\b",
    r"\btrends?\b",
    r"\bwhat is\b",
)

EDITORIAL_PATH_PARTS = {
    "blog", "blogs", "article", "articles", "news",
    "insights", "guides", "reviews", "comparison",
    "comparisons",
}

PRODUCT_EVIDENCE_TERMS = (
    "software", "platform", "application", "app",
    "product", "dashboard", "sign up", "sign in",
    "get started", "request a demo", "pricing",
    "features", "manage your",
)

GENERIC_ARTICLE_TERMS = (
    "in this article",
    "in this guide",
    "read our guide",
    "this blog",
    "top software",
    "best software",
    "software comparison",
)


def _as_list(value: Any) -> list[str]:
    if isinstance(value, list):
        return [
            str(item).strip()
            for item in value
            if item is not None and str(item).strip()
        ]

    if isinstance(value, str):
        return [
            item.strip()
            for item in value.split(",")
            if item.strip()
        ]

    return []


def _as_text(value: Any) -> str:
    return str(value).strip() if value is not None else ""


def _build_search_query(query_profile: dict) -> str:
    category = _as_text(query_profile.get("category"))
    app_name = _as_text(query_profile.get("app_name"))
    description = _as_text(query_profile.get("description"))
    technologies = _as_list(query_profile.get("technologies"))[:5]
    features = _as_list(query_profile.get("features"))[:6]

    parts = [
        "Find real commercial software products and SaaS applications",
        f"similar to {app_name}" if app_name else "",
        f"Category: {category}" if category else "",
        f"Application purpose: {description[:350]}" if description else "",
        "Required capabilities: " + ", ".join(features) if features else "",
        "Known technologies: " + ", ".join(technologies) if technologies else "",
        (
            "Prioritize official product homepages, product feature pages "
            "and pricing pages. Exclude comparison articles, blogs, "
            "reviews, tutorials and generic directories."
        ),
    ]

    return " ".join(part for part in parts if part).strip()


def _extract_evidence(candidate: dict) -> dict:
    """Extract only terms explicitly present in available source text."""

    text = " ".join(
        [
            _as_text(candidate.get("name")),
            _as_text(candidate.get("description")),
        ]
    ).lower()

    features = [
        feature
        for feature, patterns in FEATURE_PATTERNS.items()
        if any(re.search(pattern, text) for pattern in patterns)
    ]

    technologies = [
        technology
        for technology, pattern in TECHNOLOGY_PATTERNS.items()
        if re.search(pattern, text)
    ]

    result = dict(candidate)

    existing_features = _as_list(result.get("features"))
    existing_technologies = _as_list(result.get("technologies"))

    result["features"] = list(dict.fromkeys(existing_features + features))
    result["technologies"] = list(
        dict.fromkeys(existing_technologies + technologies)
    )

    provenance = dict(result.get("metadata_provenance") or {})
    provenance["features"] = (
        "source_content" if result["features"] else "not_found_in_search_evidence"
    )
    provenance["technologies"] = (
        "source_content"
        if result["technologies"]
        else "not_found_in_search_evidence"
    )
    provenance.setdefault("category", "not_independently_verified")

    result["metadata_provenance"] = provenance
    return result


def _is_github_repository(candidate: dict) -> bool:
    """Accept repository URLs, not GitHub topics, search or profile pages."""

    source = _as_text(candidate.get("source")).lower()
    url = _as_text(candidate.get("url"))

    if "github public api" in source:
        return True

    parsed = urlparse(url)

    if parsed.netloc.lower() not in {"github.com", "www.github.com"}:
        return False

    parts = [part for part in parsed.path.strip("/").split("/") if part]

    if len(parts) < 2:
        return False

    excluded = {
        "topics", "search", "collections", "orgs",
        "features", "marketplace", "sponsors",
    }

    return parts[0].lower() not in excluded


def _is_editorial_result(candidate: dict) -> bool:
    title = _as_text(candidate.get("name")).lower()
    description = _as_text(candidate.get("description")).lower()
    parsed = urlparse(_as_text(candidate.get("url")))

    path_parts = {
        part.lower()
        for part in parsed.path.split("/")
        if part
    }

    if path_parts.intersection(EDITORIAL_PATH_PARTS):
        return True

    if any(re.search(pattern, title) for pattern in EDITORIAL_TITLE_PATTERNS):
        return True

    return any(term in description for term in GENERIC_ARTICLE_TERMS)


def _classify_candidate(candidate: dict) -> str:
    if _is_github_repository(candidate):
        return "open_source_project"

    if _is_editorial_result(candidate):
        return "industry_insight"

    text = (
        _as_text(candidate.get("name")) + " "
        + _as_text(candidate.get("description"))
    ).lower()

    if any(term in text for term in PRODUCT_EVIDENCE_TERMS):
        return "software_product_candidate"

    return "unverified_result"


def _deduplicate_candidates(candidates: list[dict]) -> list[dict]:
    deduplicated = []
    seen_urls = set()

    for candidate in candidates:
        if not isinstance(candidate, dict):
            continue

        url = _as_text(candidate.get("url")).rstrip("/").lower()

        if not url or url in seen_urls:
            continue

        seen_urls.add(url)
        deduplicated.append(candidate)

    return deduplicated


def _rank_candidates(
    query_profile: dict,
    candidates: list[dict],
    top_k: int,
) -> list[dict]:
    if not candidates:
        return []

    return match_similar_applications(
        query_profile=query_profile,
        candidates=candidates,
        top_k=top_k,
    )


def discover_applications(
    query_profile: dict,
    include_github: bool = True,
    top_k: int = 8,
) -> dict:
    """Search, enrich, classify and rank application candidates."""

    top_k = max(1, min(int(top_k), 20))
    search_query = _build_search_query(query_profile)

    provider = get_search_provider()
    tavily_response = provider.search_applications(
        query=search_query,
        max_results=max(8, min(top_k * 3, 20)),
    )

    tavily_candidates = list(tavily_response.get("results", []))
    sources_used = [provider.provider_name] if tavily_candidates else []

    github_candidates = []

    if include_github:
        github_keywords = " ".join(
            [
                _as_text(query_profile.get("category")),
                _as_text(query_profile.get("app_name")),
                *_as_list(query_profile.get("technologies"))[:3],
            ]
        ).strip()

        if github_keywords:
            github_candidates = search_github_repositories(
                github_keywords,
                limit=min(top_k, 10),
            )

            if github_candidates:
                sources_used.append("GitHub Public API")

    all_candidates = _deduplicate_candidates(
        tavily_candidates + github_candidates
    )

    groups = {
        "software_product_candidate": [],
        "open_source_project": [],
        "industry_insight": [],
        "unverified_result": [],
    }

    for original in all_candidates:
        candidate = _extract_evidence(original)
        result_type = _classify_candidate(candidate)
        candidate["result_type"] = result_type
        groups[result_type].append(candidate)

    ranked_products = _rank_candidates(
        query_profile, groups["software_product_candidate"], top_k
    )
    ranked_open_source = _rank_candidates(
        query_profile, groups["open_source_project"], top_k
    )

    # Counts describe all classified candidates, not only displayed items.
    classification_summary = {
        "software_products": len(groups["software_product_candidate"]),
        "open_source_projects": len(groups["open_source_project"]),
        "industry_insights": len(groups["industry_insight"]),
        "unverified_results": len(groups["unverified_result"]),
    }

    return {
        "results": ranked_products,
        "open_source_projects": ranked_open_source,
        "industry_insights": groups["industry_insight"][:top_k],
        "unverified_results": groups["unverified_result"][:top_k],
        "total_candidates_evaluated": len(all_candidates),
        "classification_summary": classification_summary,
        "displayed_counts": {
            "software_products": len(ranked_products),
            "open_source_projects": len(ranked_open_source),
            "industry_insights": min(len(groups["industry_insight"]), top_k),
            "unverified_results": min(len(groups["unverified_result"]), top_k),
        },
        "sources_used": sources_used,
        "search_query": search_query,
        "search_provider": provider.provider_name,
        "search_usage": tavily_response.get("usage"),
        "retrieved_at": tavily_response.get("retrieved_at"),
        "data_mode": "live_external_search",
    }
