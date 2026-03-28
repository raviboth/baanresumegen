"""Service layer for TargetedResume CRUD operations."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.profile import Profile
from app.models.targeted_resume import TargetedResume
from app.schemas.targeted_resume import TargetedResumeCreate, TargetedResumeUpdate


def _build_header_info(profile: Profile) -> dict:
    """Compose header_info dict from the active profile.

    Also builds a formatted subtitle string joining citizenship+location,
    languages, and custom text with " | ".
    """
    header: dict = {
        "name": f"{profile.first_name} {profile.last_name}",
        "email": profile.email,
        "phone": profile.phone,
        "links": profile.links,
        "citizenship_status": profile.citizenship_status,
        "location_city": profile.location_city,
        "location_state": profile.location_state,
        "languages": profile.languages,
        "custom_header_text": profile.custom_header_text,
    }

    # Build subtitle parts
    subtitle_parts: list[str] = []

    # Citizenship + location  e.g. "US Permanent Resident in City, ST"
    cs = profile.citizenship_status
    city = profile.location_city
    state = profile.location_state
    if cs or city or state:
        location_str = ", ".join(filter(None, [city, state]))
        if cs and location_str:
            subtitle_parts.append(f"{cs} in {location_str}")
        elif cs:
            subtitle_parts.append(cs)
        elif location_str:
            subtitle_parts.append(location_str)

    # Languages  e.g. "Fluent in English, Thai"
    if profile.languages:
        lang_names = [lang["language"] for lang in profile.languages if "language" in lang]
        if lang_names:
            subtitle_parts.append(f"Fluent in {', '.join(lang_names)}")

    # Custom text
    if profile.custom_header_text:
        subtitle_parts.append(profile.custom_header_text)

    header["subtitle"] = " | ".join(subtitle_parts) if subtitle_parts else None
    return header


def get_resumes(db: Session, profile_id: int) -> list[TargetedResume]:
    """Return all targeted resumes for the given profile."""
    return (
        db.query(TargetedResume)
        .filter(TargetedResume.profile_id == profile_id)
        .order_by(TargetedResume.updated_at.desc())
        .all()
    )


def get_resume(db: Session, resume_id: int, profile_id: int) -> TargetedResume:
    """Return a single targeted resume by id, scoped to the given profile.

    Raises 404 if not found.
    """
    resume = (
        db.query(TargetedResume)
        .filter(
            TargetedResume.id == resume_id,
            TargetedResume.profile_id == profile_id,
        )
        .first()
    )
    if resume is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Targeted resume {resume_id} not found.",
        )
    return resume


def create_resume(
    db: Session,
    profile_id: int,
    data: TargetedResumeCreate,
) -> TargetedResume:
    """Create a new targeted resume.

    Auto-fills header_info from the active profile when not provided.
    Defaults export_folder_name to the resume name when not set.
    """
    header_info = data.header_info
    if header_info is None:
        profile = db.query(Profile).filter(Profile.id == profile_id).first()
        if profile is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Profile {profile_id} not found.",
            )
        header_info = _build_header_info(profile)

    export_folder = data.export_folder_name if data.export_folder_name else data.name

    resume = TargetedResume(
        profile_id=profile_id,
        template_id=data.template_id,
        name=data.name,
        header_info=header_info,
        selected_experience_ids=data.selected_experience_ids,
        selected_skill_ids=data.selected_skill_ids,
        section_order=data.section_order,
        export_folder_name=export_folder,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)
    return resume


def update_resume(
    db: Session,
    resume_id: int,
    profile_id: int,
    data: TargetedResumeUpdate,
) -> TargetedResume:
    """Update an existing targeted resume. Raises 404 if not found."""
    resume = get_resume(db, resume_id, profile_id)
    update_data = data.model_dump(exclude_unset=True)
    # Prevent changing profile_id through update
    update_data.pop("profile_id", None)
    for field, value in update_data.items():
        setattr(resume, field, value)
    db.commit()
    db.refresh(resume)
    return resume


def sync_resume_profile(db: Session, resume_id: int, profile_id: int) -> TargetedResume:
    """Overwrite a resume's header_info with the current active profile data."""
    resume = get_resume(db, resume_id, profile_id)
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Profile {profile_id} not found.",
        )
    resume.header_info = _build_header_info(profile)
    db.commit()
    db.refresh(resume)
    return resume


def delete_resume(db: Session, resume_id: int, profile_id: int) -> None:
    """Delete a targeted resume. Raises 404 if not found."""
    resume = get_resume(db, resume_id, profile_id)
    db.delete(resume)
    db.commit()
