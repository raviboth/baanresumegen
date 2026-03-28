"""Service layer for Skill CRUD operations."""

from collections import defaultdict

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.skill import Skill
from app.schemas.skill import SkillCreate, SkillResponse, SkillUpdate


def get_skills(
    db: Session,
    profile_id: int,
    category: str | None = None,
) -> list[Skill]:
    """Return all skills for the given profile, optionally filtered by category."""
    query = db.query(Skill).filter(Skill.profile_id == profile_id)
    if category is not None:
        query = query.filter(Skill.category == category)
    return query.order_by(Skill.category, Skill.name).all()


def get_skills_grouped(
    db: Session,
    profile_id: int,
) -> list[dict]:
    """Return skills grouped by category.

    Returns a list of dicts like:
        [{"category": "Languages", "skills": [SkillResponse, ...]}, ...]
    """
    skills = (
        db.query(Skill)
        .filter(Skill.profile_id == profile_id)
        .order_by(Skill.category, Skill.name)
        .all()
    )

    groups: dict[str, list[SkillResponse]] = defaultdict(list)
    for skill in skills:
        groups[skill.category].append(SkillResponse.model_validate(skill))

    return [
        {"category": cat, "skills": items}
        for cat, items in groups.items()
    ]


def get_skill(db: Session, skill_id: int, profile_id: int) -> Skill:
    """Return a single skill by id, scoped to the given profile.

    Raises 404 if not found.
    """
    skill = (
        db.query(Skill)
        .filter(Skill.id == skill_id, Skill.profile_id == profile_id)
        .first()
    )
    if skill is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Skill {skill_id} not found.",
        )
    return skill


def create_skill(db: Session, profile_id: int, data: SkillCreate) -> Skill:
    """Create a new skill for the given profile."""
    skill = Skill(
        profile_id=profile_id,
        name=data.name,
        category=data.category,
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


def update_skill(
    db: Session,
    skill_id: int,
    profile_id: int,
    data: SkillUpdate,
) -> Skill:
    """Update an existing skill. Raises 404 if not found."""
    skill = get_skill(db, skill_id, profile_id)
    update_data = data.model_dump(exclude_unset=True)
    # Prevent changing profile_id through update
    update_data.pop("profile_id", None)
    for field, value in update_data.items():
        setattr(skill, field, value)
    db.commit()
    db.refresh(skill)
    return skill


def delete_skill(db: Session, skill_id: int, profile_id: int) -> None:
    """Delete a skill. Raises 404 if not found."""
    skill = get_skill(db, skill_id, profile_id)
    db.delete(skill)
    db.commit()
