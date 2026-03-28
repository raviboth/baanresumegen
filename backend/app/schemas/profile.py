"""Pydantic schemas for the Profile model."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.common import LanguageItem, LinkItem


class ProfileBase(BaseModel):
    """Shared fields for Profile create/update."""

    first_name: str
    last_name: str
    email: str | None = None
    phone: str | None = None
    links: list[LinkItem] | None = None
    citizenship_status: str | None = None
    location_city: str | None = None
    location_state: str | None = None
    languages: list[LanguageItem] | None = None
    custom_header_text: str | None = None


class ProfileCreate(ProfileBase):
    """All required fields for creating a Profile."""

    pass


class ProfileUpdate(BaseModel):
    """All fields optional for partial updates."""

    first_name: str | None = None
    last_name: str | None = None
    email: str | None = None
    phone: str | None = None
    links: list[LinkItem] | None = None
    citizenship_status: str | None = None
    location_city: str | None = None
    location_state: str | None = None
    languages: list[LanguageItem] | None = None
    custom_header_text: str | None = None


class ProfileResponse(ProfileBase):
    """Profile response including id and timestamps."""

    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
