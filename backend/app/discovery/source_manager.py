from app.ai_engine.application_matcher import match_similar_applications
from app.discovery.knowledge_base import KNOWLEDGE_BASE_APPS
from app.services.github_service import search_github_repositories


def discover_applications(query_profile: dict, include_github: bool = True, top_k: int = 8) -> dict:
    """Aggregate curated knowledge base + optional public GitHub search results."""
    candidates = list(KNOWLEDGE_BASE_APPS)
    sources_used = ["Curated Knowledge Base"]

    if include_github:
        keywords = " ".join(
            [
                query_profile.get("category", ""),
                *(query_profile.get("technologies", [])[:2]),
                query_profile.get("app_name", ""),
            ]
        ).strip()
        if keywords:
            gh_results = search_github_repositories(keywords, limit=5)
            if gh_results:
                candidates.extend(gh_results)
                sources_used.append("GitHub Public API")

    # Optional category pre-filter if strictly requested
    category = (query_profile.get("category") or "").strip().lower()
    if category and category != "all":
        cat_matches = [c for c in candidates if category in (c.get("category") or "").lower()]
        if cat_matches:
            candidates = cat_matches

    ranked = match_similar_applications(query_profile, candidates, top_k=top_k)
    return {
        "results": ranked,
        "total_candidates_evaluated": len(candidates),
        "sources_used": sources_used,
    }
