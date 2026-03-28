"""Pydantic schemas for the Template model."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TemplateBase(BaseModel):
    """Shared fields for Template create/update."""

    profile_id: int
    name: str
    html_content: str
    css_content: str
    description: str | None = None


class TemplateCreate(TemplateBase):
    """All required fields for creating a Template."""

    pass


class TemplateUpdate(BaseModel):
    """All fields optional for partial updates."""

    profile_id: int | None = None
    name: str | None = None
    html_content: str | None = None
    css_content: str | None = None
    description: str | None = None


class TemplateResponse(TemplateBase):
    """Template response including id and timestamps."""

    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TemplateSummary(BaseModel):
    """Lightweight template response without content fields."""

    id: int
    profile_id: int
    name: str
    description: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
