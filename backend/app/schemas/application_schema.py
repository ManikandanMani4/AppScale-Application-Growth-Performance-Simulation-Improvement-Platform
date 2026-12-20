from typing import Literal, Optional
from urllib.parse import urlparse

from pydantic import BaseModel, Field, field_validator

ALLOWED_APP_TYPES = Literal[
    "Web Application",
    "Mobile Application",
    "Desktop Application",
    "API / Backend Service",
    "CLI / Developer Tool",
    "Data / AI Application",
]

ALLOWED_SOURCE_TYPES = Literal[
    "Website URL",
    "GitHub Repository",
    "ZIP Project",
]


def _validate_source_value(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return ""
    # Reject dangerous URI schemes like javascript: or data:
    lowered = cleaned.lower()
    if lowered.startswith(("javascript:", "data:", "vbscript:", "file:")):
        raise ValueError("Unsupported or unsafe URL scheme in source_value")
    if "://" in cleaned:
        parsed = urlparse(cleaned)
        if parsed.scheme not in ("http", "https"):
            raise ValueError("Only http:// and https:// URLs are permitted")
    return cleaned


class ApplicationBase(BaseModel):
    app_name: str = Field(min_length=2, max_length=200)
    app_type: ALLOWED_APP_TYPES = "Web Application"
    description: Optional[str] = Field(default="", max_length=2000)
    technologies: Optional[str] = Field(default="", max_length=500)
    source_type: Optional[ALLOWED_SOURCE_TYPES] = "Website URL"
    source_value: Optional[str] = Field(default="", max_length=500)

    @field_validator("app_name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Application name must be at least 2 characters")
        return cleaned

    @field_validator("source_value")
    @classmethod
    def check_source_value(cls, v: Optional[str]) -> Optional[str]:
        return _validate_source_value(v)


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(ApplicationBase):
    pass
