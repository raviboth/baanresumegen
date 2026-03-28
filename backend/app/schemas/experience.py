"""Pydantic schemas for the Experience model."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, field_validator


VALID_SECTION_TYPES = ("work", "education", "project", "certification", "summary")

_SECTION_TYPE_LITERAL = Literal["work", "education", "project", "certification", "summary"]


class ExperienceBase(BaseModel):
    """Shared fields for Experience create/update."""

    profile_id: int
    company: str
    title: str
    start_date: str | None = None
    end_date: str | None = None
    status: str | None = None
    gpa: str | None = None
    bullets: list[str] | None = None
    tags: list[str] | None = None
    section_type: _SECTION_TYPE_LITERAL


class ExperienceCreate(BaseModel):
    """Fields the client provides when creating an Experience.
    profile_id is resolved server-side from active profile."""

    company: str = ""
    title: str
    start_date: str | None = None
    end_date: str | None = None
    status: str | None = None
    gpa: str | None = None
    bullets: list[str] | None = None
    tags: list[str] | None = None
    section_type: _SECTION_TYPE_LITERAL


class ExperienceUpdate(BaseModel):
    """All fields optional for partial updates."""

    profile_id: int | None = None
    company: str | None = None
    title: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    status: str | None = None
    gpa: str | None = None
    bullets: list[str] | None = None
    tags: list[str] | None = None
    section_type: _SECTION_TYPE_LITERAL | None = None


class ExperienceResponse(ExperienceBase):
    """Experience response including id and timestamps."""

    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
