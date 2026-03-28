"""Pydantic schemas for the SkillCategory model."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SkillCategoryCreate(BaseModel):
    name: str
    display_title: str
    skill_ids: list[int] | None = None


class SkillCategoryUpdate(BaseModel):
    name: str | None = None
    display_title: str | None = None
    skill_ids: list[int] | None = None


class SkillCategoryResponse(BaseModel):
    id: int
    profile_id: int
    name: str
    display_title: str
    skill_ids: list[int] | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
