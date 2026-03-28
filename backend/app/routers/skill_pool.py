"""FastAPI router for the global skill pool."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.skill_pool import SkillPool
from app.schemas.skill_pool import SkillPoolCreate, SkillPoolResponse

router = APIRouter(prefix="/api/skill-pool", tags=["skill-pool"])


@router.get("")
def list_skill_pool(db: Session = Depends(get_db)) -> list[SkillPoolResponse]:
    """List all skills in the global pool."""
    rows = db.query(SkillPool).order_by(SkillPool.name).all()
    return [SkillPoolResponse.model_validate(r) for r in rows]


@router.post("", response_model=SkillPoolResponse, status_code=status.HTTP_201_CREATED)
def create_pool_skill(
    data: SkillPoolCreate,
    db: Session = Depends(get_db),
) -> SkillPoolResponse:
    """Add a new skill to the global pool."""
    existing = db.query(SkillPool).filter(SkillPool.name == data.name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Skill '{data.name}' already exists in the pool.",
        )
    skill = SkillPool(name=data.name)
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return SkillPoolResponse.model_validate(skill)


@router.delete("/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_pool_skill(
    skill_id: int,
    db: Session = Depends(get_db),
) -> None:
    """Remove a skill from the global pool."""
    skill = db.query(SkillPool).filter(SkillPool.id == skill_id).first()
    if skill is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Pool skill {skill_id} not found.",
        )
    db.delete(skill)
    db.commit()
