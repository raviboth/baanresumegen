"""Pydantic schemas for the SnippetCategory model."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SnippetCategoryBase(BaseModel):
    """Shared fields for SnippetCategory create/update."""

    profile_id: int
    name: str
    description: str | None = None


class SnippetCategoryCreate(BaseModel):
    """Fields the client provides when creating a SnippetCategory.
    profile_id is resolved server-side from active profile."""

    name: str
    description: str | None = None


class SnippetCategoryUpdate(BaseModel):
    """All fields optional for partial updates."""

    profile_id: int | None = None
    name: str | None = None
    description: str | None = None


class SnippetCategoryResponse(SnippetCategoryBase):
    """SnippetCategory response including id and created_at."""

    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
