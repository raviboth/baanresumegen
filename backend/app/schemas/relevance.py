"""Pydantic schemas for snippet relevance scoring."""

from pydantic import BaseModel, Field


class RelevanceRequest(BaseModel):
    """Request body for finding relevant snippets."""

    job_description: str
    limit: int = Field(default=10, ge=1, le=100)


class RelevantSnippet(BaseModel):
    """A single snippet with its relevance score."""

    snippet_id: int
    title: str
    content: str
    tags: list[str]
    category_name: str
    match_score: float
    matched_keywords: list[str]


class RelevanceResponse(BaseModel):
    """Response containing ranked relevant snippets."""

    snippets: list[RelevantSnippet]
