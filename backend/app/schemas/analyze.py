"""Pydantic schemas for the keyword analysis endpoint."""

from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    """Request body for POST /api/analyze."""

    resume_id: int
    variant_id: int | None = None
    job_description: str


class CandidateExperience(BaseModel):
    """An experience from the master bank that matches a missing keyword."""

    experience_id: int
    company: str
    title: str
    matching_bullets: list[str] = Field(default_factory=list)


class KeywordMatch(BaseModel):
    """A missing keyword together with candidate experiences that contain it."""

    keyword: str
    candidate_experiences: list[CandidateExperience] = Field(default_factory=list)


class AnalyzeResponse(BaseModel):
    """Response body for POST /api/analyze."""

    matched: list[str]
    missing: list[str]
    match_score: float
    suggestions: list[KeywordMatch]
