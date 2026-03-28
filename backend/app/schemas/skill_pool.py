"""Pydantic schemas for the SkillPool model."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SkillPoolCreate(BaseModel):
    name: str


class SkillPoolResponse(BaseModel):
    id: int
    name: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
