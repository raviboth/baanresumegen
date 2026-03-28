"""Pydantic schemas for the Snippet model."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SnippetBase(BaseModel):
    """Shared fields for Snippet create/update."""

    profile_id: int
    category_id: int | None = None
    title: str
    content: str
    tags: list[str] | None = None
    linked_experience_ids: list[int] | None = None
    linked_skill_ids: list[int] | None = None


class SnippetCreate(BaseModel):
    """Fields the client provides when creating a Snippet.
    profile_id is resolved server-side from active profile."""

    category_id: int | None = None
    title: str
    content: str
    tags: list[str] | None = None
    linked_experience_ids: list[int] | None = None
    linked_skill_ids: list[int] | None = None


class SnippetUpdate(BaseModel):
    """All fields optional for partial updates."""

    profile_id: int | None = None
    category_id: int | None = None
    title: str | None = None
    content: str | None = None
    tags: list[str] | None = None
    linked_experience_ids: list[int] | None = None
    linked_skill_ids: list[int] | None = None


class SnippetResponse(SnippetBase):
    """Snippet response including id and timestamps."""

    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SnippetDetailResponse(SnippetResponse):
    """Extended response with soft-integrity warnings for orphaned references."""

    warnings: list[str] = []
