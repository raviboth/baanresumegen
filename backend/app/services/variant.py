"""Service layer for Variant CRUD operations."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.variant import Variant
from app.schemas.variant import VariantCreate, VariantUpdate


def get_variants(db: Session, resume_id: int) -> list[Variant]:
    """Return all variants for the given targeted resume."""
    return (
        db.query(Variant)
        .filter(Variant.targeted_resume_id == resume_id)
        .order_by(Variant.updated_at.desc())
        .all()
    )


def get_variant(db: Session, variant_id: int, resume_id: int) -> Variant:
    """Return a single variant by id, scoped to the given resume.

    Raises 404 if not found.
    """
    variant = (
        db.query(Variant)
        .filter(
            Variant.id == variant_id,
            Variant.targeted_resume_id == resume_id,
        )
        .first()
    )
    if variant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Variant {variant_id} not found.",
        )
    return variant


def create_variant(
    db: Session,
    resume_id: int,
    data: VariantCreate,
) -> Variant:
    """Create a new variant for the given targeted resume."""
    variant = Variant(
        targeted_resume_id=resume_id,
        name=data.name,
        job_description=data.job_description,
        overrides=data.overrides,
        keyword_analysis=data.keyword_analysis,
    )
    db.add(variant)
    db.commit()
    db.refresh(variant)
    return variant


def update_variant(
    db: Session,
    variant_id: int,
    resume_id: int,
    data: VariantUpdate,
) -> Variant:
    """Update an existing variant. Raises 404 if not found."""
    variant = get_variant(db, variant_id, resume_id)
    update_data = data.model_dump(exclude_unset=True)
    # Prevent changing targeted_resume_id through update
    update_data.pop("targeted_resume_id", None)
    for field, value in update_data.items():
        setattr(variant, field, value)
    db.commit()
    db.refresh(variant)
    return variant


def delete_variant(db: Session, variant_id: int, resume_id: int) -> None:
    """Delete a variant. Raises 404 if not found."""
    variant = get_variant(db, variant_id, resume_id)
    db.delete(variant)
    db.commit()
