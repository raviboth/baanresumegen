"""Service layer for Snippet CRUD operations."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.snippet import Snippet
from app.schemas.snippet import SnippetCreate, SnippetUpdate


def get_snippets(
    db: Session,
    profile_id: int,
    category_id: int | None = None,
    tags: list[str] | None = None,
) -> list[Snippet]:
    """List snippets for a profile with optional filters."""
    query = db.query(Snippet).filter(Snippet.profile_id == profile_id)

    if category_id is not None:
        query = query.filter(Snippet.category_id == category_id)

    if tags:
        # Match snippets where ANY tag in the filter list appears in the
        # snippet's tags JSON array.  SQLite stores JSON arrays as text,
        # so we use json_each to unnest and check membership.
        from sqlalchemy import text

        tag_placeholders = ", ".join(f":tag_{i}" for i in range(len(tags)))
        tag_params = {f"tag_{i}": t for i, t in enumerate(tags)}

        tag_filter = text(
            f"EXISTS ("
            f"  SELECT 1 FROM json_each(snippets.tags) AS je"
            f"  WHERE je.value IN ({tag_placeholders})"
            f")"
        )
        query = query.filter(tag_filter).params(**tag_params)

    return query.order_by(Snippet.id).all()


def get_snippet(
    db: Session, snippet_id: int, profile_id: int
) -> Snippet:
    """Get a single snippet by ID, scoped to profile."""
    snippet = (
        db.query(Snippet)
        .filter(Snippet.id == snippet_id, Snippet.profile_id == profile_id)
        .first()
    )
    if snippet is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Snippet {snippet_id} not found.",
        )
    return snippet


def create_snippet(
    db: Session, profile_id: int, data: SnippetCreate
) -> Snippet:
    """Create a new snippet, forcing the active profile_id."""
    snippet = Snippet(
        profile_id=profile_id,
        category_id=data.category_id,
        title=data.title,
        content=data.content,
        tags=data.tags,
        linked_experience_ids=data.linked_experience_ids,
        linked_skill_ids=data.linked_skill_ids,
    )
    db.add(snippet)
    db.commit()
    db.refresh(snippet)
    return snippet


def update_snippet(
    db: Session,
    snippet_id: int,
    profile_id: int,
    data: SnippetUpdate,
) -> Snippet:
    """Partial-update a snippet."""
    snippet = get_snippet(db, snippet_id, profile_id)

    update_data = data.model_dump(exclude_unset=True)
    # Never allow callers to move a snippet to another profile via update
    update_data.pop("profile_id", None)

    for field, value in update_data.items():
        setattr(snippet, field, value)

    db.commit()
    db.refresh(snippet)
    return snippet


def delete_snippet(
    db: Session, snippet_id: int, profile_id: int
) -> None:
    """Delete a snippet."""
    snippet = get_snippet(db, snippet_id, profile_id)
    db.delete(snippet)
    db.commit()
