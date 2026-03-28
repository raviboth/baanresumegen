"""FastAPI router for Snippet CRUD endpoints."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.common import ListResponse
from app.schemas.snippet import (
    SnippetCreate,
    SnippetDetailResponse,
    SnippetResponse,
    SnippetUpdate,
)
from app.services.common import get_active_profile_id
from app.services.integrity import check_snippet_references
from app.services.snippet import (
    create_snippet,
    delete_snippet,
    get_snippet,
    get_snippets,
    update_snippet,
)

router = APIRouter(prefix="/api/snippets", tags=["snippets"])


@router.get("", response_model=ListResponse[SnippetResponse])
def list_snippets(
    category_id: int | None = Query(None, description="Filter by category ID"),
    tags: str | None = Query(
        None, description="Comma-separated tag filter (matches ANY)"
    ),
    db: Session = Depends(get_db),
):
    """List snippets for the active profile with optional filters."""
    profile_id = get_active_profile_id(db)

    tag_list = [t.strip() for t in tags.split(",") if t.strip()] if tags else None

    items = get_snippets(
        db,
        profile_id=profile_id,
        category_id=category_id,
        tags=tag_list,
    )
    return ListResponse(items=items, count=len(items))


@router.get("/{snippet_id}", response_model=SnippetDetailResponse)
def read_snippet(snippet_id: int, db: Session = Depends(get_db)):
    """Get a single snippet by ID, with integrity warnings."""
    profile_id = get_active_profile_id(db)
    snippet = get_snippet(db, snippet_id, profile_id)
    integrity = check_snippet_references(db, snippet)
    response = SnippetDetailResponse.model_validate(snippet)
    response.warnings = integrity["warnings"]
    return response


@router.post("", response_model=SnippetResponse, status_code=201)
def create_snippet_endpoint(
    data: SnippetCreate,
    db: Session = Depends(get_db),
):
    """Create a new snippet, auto-assigning the active profile."""
    profile_id = get_active_profile_id(db)
    return create_snippet(db, profile_id, data)


@router.put("/{snippet_id}", response_model=SnippetResponse)
def update_snippet_endpoint(
    snippet_id: int,
    data: SnippetUpdate,
    db: Session = Depends(get_db),
):
    """Partial-update a snippet."""
    profile_id = get_active_profile_id(db)
    return update_snippet(db, snippet_id, profile_id, data)


@router.delete("/{snippet_id}", status_code=204)
def delete_snippet_endpoint(
    snippet_id: int, db: Session = Depends(get_db)
):
    """Delete a snippet."""
    profile_id = get_active_profile_id(db)
    delete_snippet(db, snippet_id, profile_id)
