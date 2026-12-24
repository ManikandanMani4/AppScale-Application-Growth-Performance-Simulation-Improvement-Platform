
"""Application similarity and ranking engine."""

from __future__ import annotations

from typing import Any

from app.ai_engine.embedding_service import (
    compute_similarity_matrix,
    get_embedding_backend,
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
    if value is None:
        return ""

    return str(value).strip()


def _normalize_terms(value: Any) -> set[str]:
    return {
        item.lower()
        for item in _as_list(value)
    }


def _jaccard_similarity(
    first: set[str],
    second: set[str],
) -> float:
    if not first and not second:
        return 0.0

    union = first | second

    if not union:
        return 0.0

    return len(first & second) / len(union)


def _safe_similarity_scores(
    query_text: str,
    candidate_texts: list[str],
) -> list[float]:
    if not candidate_texts:
        return []

    if not query_text.strip():
        return [0.0] * len(candidate_texts)

    try:
        scores = compute_similarity_matrix(
            query_text,
            candidate_texts,
        )

        normalized = []

        for score in scores:
            value = float(score)

            if value != value:
                value = 0.0

            normalized.append(
                max(0.0, min(1.0, value))
            )

        if len(normalized) == len(candidate_texts):
            return normalized

    except Exception:
        pass

    return [0.0] * len(candidate_texts)


def match_similar_applications(
    query_profile: dict,
    candidates: list[dict],
    top_k: int = 8,
) -> list[dict]:
    """Rank candidates using text, technology and feature similarity."""

    if not candidates:
        return []

    query_technologies = _normalize_terms(
        query_profile.get("technologies")
    )

    query_features = _normalize_terms(
        query_profile.get("features")
    )

    query_text = " ".join(
        [
            _as_text(query_profile.get("app_name")),
            _as_text(query_profile.get("category")),
            _as_text(query_profile.get("description")),
            " ".join(sorted(query_technologies)),
            " ".join(sorted(query_features)),
        ]
    ).strip()

    candidate_texts = []

    for candidate in candidates:
        candidate_texts.append(
            " ".join(
                [
                    _as_text(candidate.get("name")),
                    _as_text(candidate.get("category")),
                    _as_text(candidate.get("description")),
                    " ".join(
                        _as_list(
                            candidate.get("technologies")
                        )
                    ),
                    " ".join(
                        _as_list(
                            candidate.get("features")
                        )
                    ),
                ]
            ).strip()
        )

    text_scores = _safe_similarity_scores(
        query_text,
        candidate_texts,
    )

    try:
        engine = get_embedding_backend()
    except Exception:
        engine = "text-similarity"

    ranked: list[dict] = []

    for candidate, text_similarity in zip(
        candidates,
        text_scores,
    ):
        candidate_technologies = _normalize_terms(
            candidate.get("technologies")
        )

        candidate_features = _normalize_terms(
            candidate.get("features")
        )

        shared_technologies = sorted(
            query_technologies & candidate_technologies
        )

        shared_features = sorted(
            query_features & candidate_features
        )

        technology_similarity = _jaccard_similarity(
            query_technologies,
            candidate_technologies,
        )

        feature_similarity = _jaccard_similarity(
            query_features,
            candidate_features,
        )

        weighted_score = text_similarity * 0.55
        total_weight = 0.55

        if query_technologies:
            weighted_score += (
                technology_similarity * 0.25
            )
            total_weight += 0.25

        if query_features:
            weighted_score += (
                feature_similarity * 0.20
            )
            total_weight += 0.20

        combined_similarity = (
            weighted_score / total_weight
            if total_weight
            else 0.0
        )

        score_percentage = round(
            max(
                0.0,
                min(100.0, combined_similarity * 100),
            ),
            1,
        )

        reasons = []

        if shared_technologies:
            reasons.append(
                "Shared technologies: "
                + ", ".join(shared_technologies[:4])
            )

        if shared_features:
            reasons.append(
                "Shared features: "
                + ", ".join(shared_features[:4])
            )

        if text_similarity > 0:
            reasons.append(
                "Application description and purpose similarity"
            )

        if not reasons:
            reasons.append(
                "Insufficient matching information; "
                "review the source before comparing."
            )

        ranked.append(
            {
                **candidate,
                "similarity": score_percentage,
                "shared_technologies": shared_technologies,
                "shared_features": shared_features,
                "explanation": " · ".join(reasons),
                "matching_engine": str(engine),
                "matching_method": (
                    "Text similarity with technology "
                    "and feature overlap"
                ),
                "score_type": "estimated_similarity",
            }
        )

    ranked.sort(
        key=lambda item: item["similarity"],
        reverse=True,
    )

    return ranked[
        :max(1, min(int(top_k), 20))
    ]
