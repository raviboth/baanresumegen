"""FastAPI router for Profile CRUD endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.profile import ProfileCreate, ProfileResponse, ProfileUpdate
from app.services.profile import (
    create_profile,
    delete_profile,
    duplicate_profile,
    get_profile,
    get_profiles,
    update_profile,
)

router = APIRouter(prefix="/api/profiles", tags=["profiles"])


@router.get("", response_model=list[ProfileResponse])
def list_profiles(
    db: Session = Depends(get_db),
) -> list[ProfileResponse]:
    """List all profiles."""
    profiles = get_profiles(db)
    return [ProfileResponse.model_validate(p) for p in profiles]


@router.get("/{profile_id}", response_model=ProfileResponse)
def read_profile(
    profile_id: int,
    db: Session = Depends(get_db),
) -> ProfileResponse:
    """Get a single profile by id."""
    profile = get_profile(db, profile_id)
    return ProfileResponse.model_validate(profile)


@router.post("", response_model=ProfileResponse, status_code=status.HTTP_201_CREATED)
def create_profile_endpoint(
    data: ProfileCreate,
    db: Session = Depends(get_db),
) -> ProfileResponse:
    """Create a new profile.

    If this is the first profile, it is automatically set as the active
    profile in app_settings.
    """
    profile = create_profile(db, data)
    return ProfileResponse.model_validate(profile)


@router.put("/{profile_id}", response_model=ProfileResponse)
def update_profile_endpoint(
    profile_id: int,
    data: ProfileUpdate,
    db: Session = Depends(get_db),
) -> ProfileResponse:
    """Update an existing profile."""
    profile = update_profile(db, profile_id, data)
    return ProfileResponse.model_validate(profile)


@router.delete("/{profile_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_profile_endpoint(
    profile_id: int,
    db: Session = Depends(get_db),
) -> None:
    """Delete a profile.

    Cannot delete the last remaining profile (returns 400).
    If the active profile is deleted, another profile becomes active.
    """
    delete_profile(db, profile_id)


@router.post(
    "/{profile_id}/duplicate",
    response_model=ProfileResponse,
    status_code=status.HTTP_201_CREATED,
)
def duplicate_profile_endpoint(
    profile_id: int,
    db: Session = Depends(get_db),
) -> ProfileResponse:
    """Deep-copy a profile and all related data.

    Creates copies of experiences, skills, templates, snippet categories,
    snippets, targeted resumes, and variants with remapped IDs.
    """
    profile = duplicate_profile(db, profile_id)
    return ProfileResponse.model_validate(profile)
