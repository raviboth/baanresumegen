"""Pydantic schemas for the Variant model."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class VariantBase(BaseModel):
    """Shared fields for Variant create/update."""

    targeted_resume_id: int
    name: str
    job_description: str
    overrides: dict | None = None
    keyword_analysis: dict | None = None


class VariantCreate(VariantBase):
    """All required fields for creating a Variant."""

    pass


class VariantUpdate(BaseModel):
    """All fields optional for partial updates."""

    targeted_resume_id: int | None = None
    name: str | None = None
    job_description: str | None = None
    overrides: dict | None = None
    keyword_analysis: dict | None = None


class VariantResponse(VariantBase):
    """Variant response including id, timestamps, and hash."""

    id: int
    last_export_hash: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
