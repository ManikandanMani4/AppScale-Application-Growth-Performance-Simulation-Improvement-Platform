
from typing import Optional
from pydantic import BaseModel, Field


class ComparisonRequest(BaseModel):
    application_id: Optional[str] = None
    application_name: str = Field(
        default="My Application",
        min_length=1,
        max_length=200,
    )
    own_features: list[str] = Field(
        default_factory=list,
        max_length=200,
    )
    competitor_name: str = Field(
        min_length=1,
        max_length=200,
    )
    competitor_features: list[str] = Field(
        default_factory=list,
        max_length=200,
    )
