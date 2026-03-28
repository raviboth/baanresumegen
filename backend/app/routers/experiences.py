"""FastAPI router for Experience CRUD endpoints."""

from fastapi import APIRouter, Depends, Query
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.common import ListResponse
from app.schemas.experience import (
    ExperienceCreate,
    ExperienceResponse,
    ExperienceUpdate,
)
from app.services.common import get_active_profile_id
from app.services.experience import (
    bulk_export_experiences,
    bulk_import_experiences,
    create_experience,
    delete_experience,
    get_experience,
    get_experiences,
    update_experience,
)

router = APIRouter(prefix="/api/experiences", tags=["experiences"])


@router.get("/export")
def export_experiences(
    format: str = Query("json", pattern="^(json|csv)$"),
    db: Session = Depends(get_db),
):
    """Bulk-export all experiences for the active profile."""
    profile_id = get_active_profile_id(db)
    result = bulk_export_experiences(db, profile_id, fmt=format)

    if format == "csv":
        return PlainTextResponse(content=result, media_type="text/csv")

    return {"items": result, "count": len(result)}


@router.get("", response_model=ListResponse[ExperienceResponse])
def list_experiences(
    tags: str | None = Query(None, description="Comma-separated tag filter"),
    section_type: str | None = Query(None),
    search: str | None = Query(None, description="Search company, title, bullets"),
    db: Session = Depends(get_db),
):
    """List experiences for the active profile with optional filters."""
    profile_id = get_active_profile_id(db)

    tag_list = [t.strip() for t in tags.split(",") if t.strip()] if tags else None

    items = get_experiences(
        db,
        profile_id=profile_id,
        tags=tag_list,
        section_type=section_type,
        search=search,
    )
    return ListResponse(items=items, count=len(items))


@router.get("/{experience_id}", response_model=ExperienceResponse)
def read_experience(experience_id: int, db: Session = Depends(get_db)):
    """Get a single experience by ID."""
    profile_id = get_active_profile_id(db)
    return get_experience(db, experience_id, profile_id)


@router.post("", response_model=ExperienceResponse, status_code=201)
def create_experience_endpoint(
    data: ExperienceCreate,
    db: Session = Depends(get_db),
):
    """Create a new experience, auto-assigning the active profile."""
    profile_id = get_active_profile_id(db)
    return create_experience(db, profile_id, data)


@router.put("/{experience_id}", response_model=ExperienceResponse)
def update_experience_endpoint(
    experience_id: int,
    data: ExperienceUpdate,
    db: Session = Depends(get_db),
):
    """Partial-update an experience."""
    profile_id = get_active_profile_id(db)
    return update_experience(db, experience_id, profile_id, data)


@router.delete("/{experience_id}", status_code=204)
def delete_experience_endpoint(
    experience_id: int, db: Session = Depends(get_db)
):
    """Delete an experience."""
    profile_id = get_active_profile_id(db)
    delete_experience(db, experience_id, profile_id)


@router.post("/import", status_code=201)
def import_experiences(
    items: list[ExperienceCreate],
    db: Session = Depends(get_db),
):
    """Bulk-import experiences from a JSON list."""
    profile_id = get_active_profile_id(db)
    count = bulk_import_experiences(db, profile_id, items)
    return {"imported": count}
