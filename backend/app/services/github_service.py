import re
from urllib.parse import urlparse

import requests
from fastapi import HTTPException

from app.core.config import GITHUB_TOKEN

_OWNER_REPO_RE = re.compile(r"^[A-Za-z0-9_.-]+$")


def parse_github_url(repo_url: str) -> tuple[str, str]:
    parsed = urlparse(repo_url.strip())
    if parsed.scheme not in ("http", "https") or parsed.netloc.lower() not in (
        "github.com",
        "www.github.com",
    ):
        raise HTTPException(status_code=400, detail="Only public github.com repository URLs are supported")

    parts = [p for p in parsed.path.strip("/").split("/") if p]
    if len(parts) < 2:
        raise HTTPException(status_code=400, detail="GitHub URL must include owner and repository name")

    owner, repo = parts[0], parts[1].removesuffix(".git")
    if not _OWNER_REPO_RE.match(owner) or not _OWNER_REPO_RE.match(repo):
        raise HTTPException(status_code=400, detail="Invalid GitHub repository identifier")
    return owner, repo


def _github_headers() -> dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "AppScale-Platform/1.0",
    }
    if GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"
    return headers


def inspect_github_repository(repo_url: str) -> dict:
    """Inspect a public/authorized GitHub repository via GitHub's REST API."""
    owner, repo = parse_github_url(repo_url)
    base = f"https://api.github.com/repos/{owner}/{repo}"
    headers = _github_headers()

    try:
        resp = requests.get(base, headers=headers, timeout=8)
    except requests.RequestException:
        raise HTTPException(status_code=502, detail="Unable to reach GitHub API")

    if resp.status_code == 404:
        raise HTTPException(status_code=404, detail="Repository not found or not publicly accessible")
    if resp.status_code == 403:
        raise HTTPException(status_code=429, detail="GitHub API rate limit exceeded")
    if not resp.ok:
        raise HTTPException(status_code=502, detail="GitHub API returned an unexpected error")

    data = resp.json()

    languages = []
    try:
        lang_resp = requests.get(f"{base}/languages", headers=headers, timeout=6)
        if lang_resp.ok:
            lang_map = lang_resp.json()
            total = sum(lang_map.values()) or 1
            languages = [
                {"language": name, "share_percent": round(size / total * 100, 1)}
                for name, size in sorted(lang_map.items(), key=lambda x: x[1], reverse=True)
            ]
    except requests.RequestException:
        pass

    return {
        "name": data.get("full_name", f"{owner}/{repo}"),
        "description": data.get("description") or "",
        "url": data.get("html_url", repo_url),
        "primary_language": data.get("language") or "Unknown",
        "languages": languages,
        "topics": data.get("topics") or [],
        "stars": data.get("stargazers_count", 0),
        "forks": data.get("forks_count", 0),
        "open_issues": data.get("open_issues_count", 0),
        "size_kb": data.get("size", 0),
        "license": (data.get("license") or {}).get("spdx_id"),
        "default_branch": data.get("default_branch", "main"),
        "updated_at": data.get("updated_at"),
        "analysis_type": "Authorized GitHub REST API inspection",
        "code_execution": False,
    }


def search_github_repositories(query: str, limit: int = 5) -> list[dict]:
    """Search public GitHub repositories by topic/keywords for similarity discovery."""
    cleaned = query.strip()
    if not cleaned:
        return []

    try:
        resp = requests.get(
            "https://api.github.com/search/repositories",
            params={"q": cleaned[:150], "sort": "stars", "order": "desc", "per_page": min(limit, 10)},
            headers=_github_headers(),
            timeout=6,
        )
        if not resp.ok:
            return []
        items = resp.json().get("items", [])
    except requests.RequestException:
        return []

    return [
        {
            "external_id": f"github:{item['full_name']}",
            "name": item["name"],
            "full_name": item["full_name"],
            "category": (item.get("topics") or ["Open Source"])[0].title(),
            "description": item.get("description") or "Public GitHub repository",
            "technologies": [t for t in ([item.get("language")] + (item.get("topics") or [])[:4]) if t],
            "features": (item.get("topics") or [])[:6],
            "url": item.get("html_url", ""),
            "stars": item.get("stargazers_count", 0),
            "source": "GitHub Public API",
        }
        for item in items
    ]
