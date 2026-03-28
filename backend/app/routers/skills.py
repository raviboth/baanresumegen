"""FastAPI router for Skill CRUD endpoints."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.skill import SkillCreate, SkillResponse, SkillUpdate
from app.services.common import get_active_profile_id
from app.services.skill import (
    create_skill,
    delete_skill,
    get_skill,
    get_skills,
    get_skills_grouped,
    update_skill,
)

router = APIRouter(prefix="/api/skills", tags=["skills"])


@router.get("")
def list_skills(
    category: str | None = Query(None, description="Filter by category"),
    grouped: bool = Query(False, description="Return skills grouped by category"),
    db: Session = Depends(get_db),
) -> dict | list[SkillResponse]:
    """List all skills for the active profile.

    When grouped=true, returns {"groups": [{"category": "...", "skills": [...]}]}.
    Otherwise returns a flat list of skills.
    """
    profile_id = get_active_profile_id(db)

    if grouped:
        groups = get_skills_grouped(db, profile_id)
        return {"groups": groups}

    skills = get_skills(db, profile_id, category=category)
    return [SkillResponse.model_validate(s) for s in skills]


@router.get("/{skill_id}", response_model=SkillResponse)
def read_skill(
    skill_id: int,
    db: Session = Depends(get_db),
) -> SkillResponse:
    """Get a single skill by id."""
    profile_id = get_active_profile_id(db)
    skill = get_skill(db, skill_id, profile_id)
    return SkillResponse.model_validate(skill)


@router.post("", response_model=SkillResponse, status_code=status.HTTP_201_CREATED)
def create_skill_endpoint(
    data: SkillCreate,
    db: Session = Depends(get_db),
) -> SkillResponse:
    """Create a new skill for the active profile."""
    profile_id = get_active_profile_id(db)
    skill = create_skill(db, profile_id, data)
    return SkillResponse.model_validate(skill)


@router.put("/{skill_id}", response_model=SkillResponse)
def update_skill_endpoint(
    skill_id: int,
    data: SkillUpdate,
    db: Session = Depends(get_db),
) -> SkillResponse:
    """Update an existing skill."""
    profile_id = get_active_profile_id(db)
    skill = update_skill(db, skill_id, profile_id, data)
    return SkillResponse.model_validate(skill)


@router.delete("/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_skill_endpoint(
    skill_id: int,
    db: Session = Depends(get_db),
) -> None:
    """Delete a skill."""
    profile_id = get_active_profile_id(db)
    delete_skill(db, skill_id, profile_id)
