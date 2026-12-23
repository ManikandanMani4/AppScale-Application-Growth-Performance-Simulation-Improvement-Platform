
from typing import Optional

from pydantic import BaseModel, Field


class DiscoveryRequest(BaseModel):
    application_id: Optional[str] = None
    app_name: Optional[str] = Field(default="", max_length=200)
    description: Optional[str] = Field(default="", max_length=2000)
    technologies: list[str] = Field(default_factory=list, max_length=50)
    features: list[str] = Field(default_factory=list, max_length=100)
    category: Optional[str] = Field(default="", max_length=100)
    include_github: bool = True
    top_k: int = Field(default=8, ge=1, le=20)


class SaveDiscoveryRequest(BaseModel):
    application_id: Optional[str] = None
    external_id: str = Field(min_length=1, max_length=200)
    app_name: str = Field(min_length=1, max_length=200)
    category: Optional[str] = Field(default="", max_length=100)
    similarity_score: Optional[float] = Field(default=None, ge=0, le=100)
    metadata: dict = Field(default_factory=dict)
