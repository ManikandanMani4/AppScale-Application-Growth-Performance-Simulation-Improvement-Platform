from app.ai_engine.embedding_service import compute_similarity_matrix, get_embedding_backend


def match_similar_applications(
    query_profile: dict,
    candidates: list[dict],
    top_k: int = 8,
) -> list[dict]:
    """Rank candidate applications using semantic/TF-IDF + tech/feature overlap."""
    if not candidates:
        return []

    query_techs = {t.strip().lower() for t in query_profile.get("technologies", []) if t.strip()}
    query_feats = {f.strip().lower() for f in query_profile.get("features", []) if f.strip()}
    query_text = " ".join([
        query_profile.get("app_name", ""),
        query_profile.get("category", ""),
        query_profile.get("description", ""),
        " ".join(query_techs),
        " ".join(query_feats),
    ]).strip()

    candidate_texts = [
        " ".join([
            c.get("name", ""),
            c.get("category", ""),
            c.get("description", ""),
            " ".join(c.get("technologies", [])),
            " ".join(c.get("features", [])),
        ])
        for c in candidates
    ]

    text_scores = compute_similarity_matrix(query_text, candidate_texts) if query_text else [0.3] * len(candidates)
    engine = get_embedding_backend()

    ranked: list[dict] = []
    for candidate, text_sim in zip(candidates, text_scores):
        cand_techs = {t.strip().lower() for t in candidate.get("technologies", []) if t}
        cand_feats = {f.strip().lower() for f in candidate.get("features", []) if f}

        shared_techs = sorted(query_techs & cand_techs)
        shared_feats = sorted(query_feats & cand_feats)

        tech_sim = (len(shared_techs) / max(1, len(query_techs | cand_techs))) if query_techs else 0.0
        feat_sim = (len(shared_feats) / max(1, len(query_feats | cand_feats))) if query_feats else 0.0

        combined = text_sim * 0.55 + tech_sim * 0.25 + feat_sim * 0.20
        score_pct = round(max(5.0, min(99.0, combined * 100.0)), 1)

        reasons = []
        if shared_techs:
            reasons.append(f"Shared stack: {', '.join(shared_techs[:4])}")
        if shared_feats:
            reasons.append(f"Shared features: {', '.join(shared_feats[:4])}")
        if not reasons:
            reasons.append(f"Textual similarity via {engine}")

        ranked.append({
            **candidate,
            "similarity": score_pct,
            "shared_technologies": shared_techs,
            "shared_features": shared_feats,
            "explanation": " · ".join(reasons),
            "matching_engine": engine,
        })

    ranked.sort(key=lambda item: item["similarity"], reverse=True)
    return ranked[:top_k]
