"""Service layer for SnippetCategory CRUD operations."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.snippet import Snippet
from app.models.snippet_category import SnippetCategory
from app.schemas.snippet_category import SnippetCategoryCreate, SnippetCategoryUpdate


def get_categories(db: Session, profile_id: int) -> list[SnippetCategory]:
    """List all snippet categories for a profile."""
    return (
        db.query(SnippetCategory)
        .filter(SnippetCategory.profile_id == profile_id)
        .order_by(SnippetCategory.id)
        .all()
    )


def get_category(
    db: Session, category_id: int, profile_id: int
) -> SnippetCategory:
    """Get a single snippet category by ID, scoped to profile."""
    cat = (
        db.query(SnippetCategory)
        .filter(
            SnippetCategory.id == category_id,
            SnippetCategory.profile_id == profile_id,
        )
        .first()
    )
    if cat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"SnippetCategory {category_id} not found.",
        )
    return cat


def create_category(
    db: Session, profile_id: int, data: SnippetCategoryCreate
) -> SnippetCategory:
    """Create a new snippet category, forcing the active profile_id."""
    cat = SnippetCategory(
        profile_id=profile_id,
        name=data.name,
        description=data.description,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


def update_category(
    db: Session,
    category_id: int,
    profile_id: int,
    data: SnippetCategoryUpdate,
) -> SnippetCategory:
    """Partial-update a snippet category."""
    cat = get_category(db, category_id, profile_id)

    update_data = data.model_dump(exclude_unset=True)
    # Never allow callers to move a category to another profile via update
    update_data.pop("profile_id", None)

    for field, value in update_data.items():
        setattr(cat, field, value)

    db.commit()
    db.refresh(cat)
    return cat


def delete_category(
    db: Session, category_id: int, profile_id: int
) -> None:
    """Delete a snippet category.

    Snippets referencing this category have their category_id set to NULL
    so they are not orphaned or lost.
    """
    cat = get_category(db, category_id, profile_id)

    # Nullify category_id on associated snippets rather than deleting them
    db.query(Snippet).filter(Snippet.category_id == category_id).update(
        {"category_id": None}
    )

    db.delete(cat)
    db.commit()
