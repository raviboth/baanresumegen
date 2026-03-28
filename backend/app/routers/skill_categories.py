"""FastAPI router for profile-scoped skill categories."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.skill_category import SkillCategory
from app.schemas.skill_category import (
    SkillCategoryCreate,
    SkillCategoryResponse,
    SkillCategoryUpdate,
)
from app.services.common import get_active_profile_id

router = APIRouter(prefix="/api/skill-categories", tags=["skill-categories"])


@router.get("")
def list_skill_categories(
    db: Session = Depends(get_db),
) -> list[SkillCategoryResponse]:
    """List all skill categories for the active profile."""
    profile_id = get_active_profile_id(db)
    rows = (
        db.query(SkillCategory)
        .filter(SkillCategory.profile_id == profile_id)
        .order_by(SkillCategory.id)
        .all()
    )
    return [SkillCategoryResponse.model_validate(r) for r in rows]


@router.post("", response_model=SkillCategoryResponse, status_code=status.HTTP_201_CREATED)
def create_skill_category(
    data: SkillCategoryCreate,
    db: Session = Depends(get_db),
) -> SkillCategoryResponse:
    """Create a new skill category for the active profile."""
    profile_id = get_active_profile_id(db)
    cat = SkillCategory(
        profile_id=profile_id,
        name=data.name,
        display_title=data.display_title,
        skill_ids=data.skill_ids or [],
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return SkillCategoryResponse.model_validate(cat)


@router.put("/{category_id}", response_model=SkillCategoryResponse)
def update_skill_category(
    category_id: int,
    data: SkillCategoryUpdate,
    db: Session = Depends(get_db),
) -> SkillCategoryResponse:
    """Update a skill category."""
    profile_id = get_active_profile_id(db)
    cat = (
        db.query(SkillCategory)
        .filter(SkillCategory.id == category_id, SkillCategory.profile_id == profile_id)
        .first()
    )
    if cat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Skill category {category_id} not found.",
        )
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(cat, field, value)
    db.commit()
    db.refresh(cat)
    return SkillCategoryResponse.model_validate(cat)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_skill_category(
    category_id: int,
    db: Session = Depends(get_db),
) -> None:
    """Delete a skill category."""
    profile_id = get_active_profile_id(db)
    cat = (
        db.query(SkillCategory)
        .filter(SkillCategory.id == category_id, SkillCategory.profile_id == profile_id)
        .first()
    )
    if cat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Skill category {category_id} not found.",
        )
    db.delete(cat)
    db.commit()
