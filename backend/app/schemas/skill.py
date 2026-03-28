"""Pydantic schemas for the Skill model."""

from pydantic import BaseModel, ConfigDict


class SkillBase(BaseModel):
    """Shared fields for Skill create/update."""

    profile_id: int
    name: str
    category: str


class SkillCreate(BaseModel):
    """Fields the client provides when creating a Skill.
    profile_id is resolved server-side from active profile."""

    name: str
    category: str


class SkillUpdate(BaseModel):
    """All fields optional for partial updates."""

    profile_id: int | None = None
    name: str | None = None
    category: str | None = None


class SkillResponse(SkillBase):
    """Skill response including id."""

    id: int

    model_config = ConfigDict(from_attributes=True)
