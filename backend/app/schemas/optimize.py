"""Pydantic schemas for the AI optimize endpoint."""

from typing import Literal

from pydantic import BaseModel, Field


class OptimizeRequest(BaseModel):
    """Request body for POST /api/optimize."""

    resume_id: int | None = None
    variant_id: int | None = None
    snippet_id: int | None = None
    job_description: str = Field(..., min_length=1)
    mode: Literal["keyword", "ai"] = "keyword"


class BulletSuggestion(BaseModel):
    """A single bullet reword suggestion."""

    experience_id: int
    bullet_index: int
    original: str
    suggested: str


class TextSuggestion(BaseModel):
    """A generic text reword suggestion (summary or snippet)."""

    original: str | None = None
    suggested: str


class OptimizeResponse(BaseModel):
    """Response body for POST /api/optimize."""

    mode: str
    bullet_suggestions: list[BulletSuggestion] = []
    summary_suggestion: TextSuggestion | None = None
    snippet_suggestion: TextSuggestion | None = None
