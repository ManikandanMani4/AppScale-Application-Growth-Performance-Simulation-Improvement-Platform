def compare_application_features(
    own_name: str,
    own_features: list[str],
    competitor_name: str,
    competitor_features: list[str],
) -> dict:
    """Compare normalized feature sets between user app and competitor."""
    own_map = {f.strip().lower(): f.strip() for f in own_features if f and f.strip()}
    comp_map = {f.strip().lower(): f.strip() for f in competitor_features if f and f.strip()}

    own_keys = set(own_map)
    comp_keys = set(comp_map)

    common = sorted(own_map[k] for k in own_keys & comp_keys)
    own_only = sorted(own_map[k] for k in own_keys - comp_keys)
    competitor_only = sorted(comp_map[k] for k in comp_keys - own_keys)

    union_keys = sorted(own_keys | comp_keys)
    matrix = [
        {
            "feature": own_map.get(k) or comp_map[k],
            "own": k in own_keys,
            "competitor": k in comp_keys,
            "status": (
                "common"
                if k in own_keys and k in comp_keys
                else "own_only"
                if k in own_keys
                else "competitor_only"
            ),
        }
        for k in union_keys
    ]

    coverage = round((len(common) / max(1, len(comp_keys))) * 100, 1) if comp_keys else 0.0
    parity = round((len(common) / max(1, len(union_keys))) * 100, 1) if union_keys else 0.0

    return {
        "application_name": own_name,
        "competitor_name": competitor_name,
        "summary": {
            "common_count": len(common),
            "own_only_count": len(own_only),
            "competitor_only_count": len(competitor_only),
            "total_unique": len(union_keys),
            "competitor_coverage_percent": coverage,
            "feature_parity_percent": parity,
        },
        "common_features": common,
        "own_only_features": own_only,
        "competitor_only_features": competitor_only,
        "matrix": matrix,
    }
