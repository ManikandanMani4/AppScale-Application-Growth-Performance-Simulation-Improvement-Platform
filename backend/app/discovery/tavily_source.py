
"""Tavily web-search provider for AppScale.

This module handles external search only. Product classification,
matching and ranking are handled by the discovery orchestration layer.
"""

from __future__ import annotations

import hashlib
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

import requests
from fastapi import HTTPException

from app.core.config import (
    TAVILY_API_KEY,
    TAVILY_SEARCH_URL,
    TAVILY_TIMEOUT_SECONDS,
)


class TavilySearchProvider:
    """Adapter for the Tavily Search API."""

    provider_name = "Tavily Web Search"

    def __init__(self) -> None:
        self.api_key = TAVILY_API_KEY
        self.endpoint = TAVILY_SEARCH_URL
        self.timeout = TAVILY_TIMEOUT_SECONDS

    def search_applications(
        self,
        query: str,
        max_results: int = 10,
    ) -> dict[str, Any]:

        if not self.api_key:
            raise HTTPException(
                status_code=503,
                detail=(
                    "Tavily is not configured. Add TAVILY_API_KEY "
                    "to backend/.env and restart AppScale."
                ),
            )

        cleaned_query = " ".join(
            (query or "").split()
        )

        if not cleaned_query:
            return {
                "query": "",
                "results": [],
                "usage": None,
                "retrieved_at": datetime.now(
                    timezone.utc
                ).isoformat(),
            }

        payload = {
            "query": cleaned_query[:1400],
            "search_depth": "basic",
            "topic": "general",
            "max_results": max(
                1,
                min(int(max_results), 20),
            ),
            "include_answer": False,
            "include_raw_content": False,
            "include_usage": True,
        }

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

        try:
            response = requests.post(
                self.endpoint,
                json=payload,
                headers=headers,
                timeout=self.timeout,
            )

        except requests.Timeout as error:
            raise HTTPException(
                status_code=504,
                detail=(
                    "Tavily search timed out. Please try again."
                ),
            ) from error

        except requests.RequestException as error:
            raise HTTPException(
                status_code=502,
                detail=(
                    "Unable to connect to the Tavily search service."
                ),
            ) from error

        if response.status_code in (401, 403):
            raise HTTPException(
                status_code=502,
                detail=(
                    "Tavily rejected the API credentials. "
                    "Check TAVILY_API_KEY in backend/.env."
                ),
            )

        if response.status_code == 429:
            raise HTTPException(
                status_code=429,
                detail=(
                    "Tavily usage limit reached. "
                    "Check your Tavily plan and available credits."
                ),
            )

        if not response.ok:
            raise HTTPException(
                status_code=502,
                detail=(
                    f"Tavily search failed with HTTP "
                    f"{response.status_code}."
                ),
            )

        try:
            data = response.json()

        except ValueError as error:
            raise HTTPException(
                status_code=502,
                detail=(
                    "Tavily returned an invalid response."
                ),
            ) from error

        retrieved_at = datetime.now(
            timezone.utc
        ).isoformat()

        normalized_results: list[dict[str, Any]] = []

        for item in data.get("results", []):
            if not isinstance(item, dict):
                continue

            url = str(
                item.get("url") or ""
            ).strip()

            title = str(
                item.get("title") or ""
            ).strip()

            content = str(
                item.get("content") or ""
            ).strip()

            if not url or not title:
                continue

            parsed_url = urlparse(url)

            if parsed_url.scheme not in ("http", "https"):
                continue

            if not parsed_url.netloc:
                continue

            external_hash = hashlib.sha256(
                url.encode("utf-8")
            ).hexdigest()[:24]

            normalized_results.append(
                {
                    "external_id": f"tavily:{external_hash}",
                    "name": title,
                    "description": content,
                    "category": "",
                    "technologies": [],
                    "features": [],
                    "url": url,
                    "source_url": url,
                    "domain": parsed_url.netloc.lower(),
                    "source": self.provider_name,
                    "source_score": item.get("score"),
                    "published_date": item.get(
                        "published_date"
                    ),
                    "retrieved_at": retrieved_at,
                    "evidence_status": (
                        "Search result only; product details "
                        "have not yet been independently verified."
                    ),
                }
            )

        return {
            "query": data.get(
                "query",
                cleaned_query,
            ),
            "results": normalized_results,
            "usage": data.get("usage"),
            "response_time": data.get("response_time"),
            "retrieved_at": retrieved_at,
        }


def get_search_provider() -> TavilySearchProvider:
    """Return the configured web-search provider."""

    return TavilySearchProvider()
