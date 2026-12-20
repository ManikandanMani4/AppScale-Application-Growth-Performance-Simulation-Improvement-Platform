import ipaddress
import re
import socket
import time
from urllib.parse import urlparse

import requests
from fastapi import HTTPException

MAX_HTML_BYTES = 512 * 1024  # 512 KB cap
_TITLE_RE = re.compile(r"<title[^>]*>(.*?)</title>", re.IGNORECASE | re.DOTALL)
_META_DESC_RE = re.compile(
    r"""<meta[^>]+name=["']description["'][^>]+content=["'](.*?)["']""",
    re.IGNORECASE | re.DOTALL,
)


def _validate_public_url(url: str) -> str:
    parsed = urlparse(url.strip())
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise HTTPException(status_code=400, detail="Valid http:// or https:// URL required")

    hostname = parsed.hostname.lower()
    if hostname in ("localhost", "127.0.0.1", "::1") or hostname.endswith(".local"):
        raise HTTPException(
            status_code=400,
            detail="Private or loopback addresses cannot be inspected by the website analyzer",
        )

    try:
        infos = socket.getaddrinfo(hostname, None)
        for info in infos:
            ip = ipaddress.ip_address(info[4][0])
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
                raise HTTPException(
                    status_code=400,
                    detail="Target resolves to a non-public IP address and was blocked for safety",
                )
    except socket.gaierror:
        raise HTTPException(status_code=400, detail="Unable to resolve website hostname")

    return url.strip()


def inspect_website_url(url: str) -> dict:
    """Safely inspect public metadata headers & HTML tags of an authorized website."""
    safe_url = _validate_public_url(url)
    start = time.perf_counter()

    try:
        resp = requests.get(
            safe_url,
            timeout=6,
            allow_redirects=False,
            stream=True,
            headers={"User-Agent": "AppScale-Inspector/1.0"},
        )
        raw = resp.raw.read(MAX_HTML_BYTES, decode_content=True)
    except requests.RequestException:
        raise HTTPException(status_code=502, detail="Unable to fetch website URL")

    elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
    html = raw.decode("utf-8", errors="ignore")

    title_match = _TITLE_RE.search(html)
    desc_match = _META_DESC_RE.search(html)

    technologies = []
    lower_html = html.lower()
    server_header = resp.headers.get("Server", "")
    powered_by = resp.headers.get("X-Powered-By", "")
    if server_header:
        technologies.append(server_header)
    if powered_by:
        technologies.append(powered_by)
    if "__next" in lower_html or "next.js" in lower_html:
        technologies.append("Next.js")
    if "react" in lower_html:
        technologies.append("React")
    if "vue" in lower_html:
        technologies.append("Vue.js")
    if "wp-content" in lower_html:
        technologies.append("WordPress")

    security_headers = {
        "strict_transport_security": "Strict-Transport-Security" in resp.headers,
        "content_security_policy": "Content-Security-Policy" in resp.headers,
        "x_frame_options": "X-Frame-Options" in resp.headers,
        "x_content_type_options": "X-Content-Type-Options" in resp.headers,
    }

    return {
        "url": safe_url,
        "status_code": resp.status_code,
        "response_time_ms": elapsed_ms,
        "uses_https": safe_url.startswith("https://"),
        "title": re.sub(r"\s+", " ", title_match.group(1)).strip()[:160] if title_match else "",
        "description": re.sub(r"\s+", " ", desc_match.group(1)).strip()[:300] if desc_match else "",
        "technologies": sorted(set(technologies)),
        "security_headers": security_headers,
        "content_type": resp.headers.get("Content-Type", ""),
        "analysis_type": "Authorized HTTP metadata inspection",
        "code_execution": False,
    }
