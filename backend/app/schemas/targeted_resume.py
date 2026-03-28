"""Pydantic schemas for the TargetedResume model."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TargetedResumeBase(BaseModel):
    """Shared fields for TargetedResume create/update."""

    profile_id: int
    template_id: int
    name: str
    header_info: dict | None = None
    selected_experience_ids: list[int] | None = None
    selected_skill_ids: list[int] | None = None
    section_order: list[str] | None = None
    export_folder_name: str | None = None


class TargetedResumeCreate(BaseModel):
    """Fields accepted from the client when creating a TargetedResume.

    profile_id is intentionally excluded because the API endpoint resolves it
    from the active profile in app_settings.
    """

    template_id: int
    name: str
    header_info: dict | None = None
    selected_experience_ids: list[int] | None = None
    selected_skill_ids: list[int] | None = None
    section_order: list[str] | None = None
    export_folder_name: str | None = None


class TargetedResumeUpdate(BaseModel):
    """All fields optional for partial updates."""

    profile_id: int | None = None
    template_id: int | None = None
    name: str | None = None
    header_info: dict | None = None
    selected_experience_ids: list[int] | None = None
    selected_skill_ids: list[int] | None = None
    section_order: list[str] | None = None
    export_folder_name: str | None = None


class TargetedResumeResponse(TargetedResumeBase):
    """TargetedResume response including id, timestamps, and hash."""

    id: int
    last_export_hash: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TargetedResumeDetailResponse(TargetedResumeResponse):
    """Extended response with soft-integrity warnings for orphaned references."""

    warnings: list[str] = []
