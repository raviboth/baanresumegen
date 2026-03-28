"""FastAPI router for SnippetCategory CRUD endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.common import ListResponse
from app.schemas.snippet_category import (
    SnippetCategoryCreate,
    SnippetCategoryResponse,
    SnippetCategoryUpdate,
)
from app.services.common import get_active_profile_id
from app.services.snippet_category import (
    create_category,
    delete_category,
    get_categories,
    update_category,
)

router = APIRouter(prefix="/api/snippet-categories", tags=["snippet-categories"])


@router.get("", response_model=ListResponse[SnippetCategoryResponse])
def list_categories(db: Session = Depends(get_db)):
    """List snippet categories for the active profile."""
    profile_id = get_active_profile_id(db)
    items = get_categories(db, profile_id)
    return ListResponse(items=items, count=len(items))


@router.post("", response_model=SnippetCategoryResponse, status_code=201)
def create_category_endpoint(
    data: SnippetCategoryCreate,
    db: Session = Depends(get_db),
):
    """Create a new snippet category, auto-assigning the active profile."""
    profile_id = get_active_profile_id(db)
    return create_category(db, profile_id, data)


@router.put("/{category_id}", response_model=SnippetCategoryResponse)
def update_category_endpoint(
    category_id: int,
    data: SnippetCategoryUpdate,
    db: Session = Depends(get_db),
):
    """Partial-update a snippet category."""
    profile_id = get_active_profile_id(db)
    return update_category(db, category_id, profile_id, data)


@router.delete("/{category_id}", status_code=204)
def delete_category_endpoint(
    category_id: int, db: Session = Depends(get_db)
):
    """Delete a snippet category. Snippets in the category have their category_id set to null."""
    profile_id = get_active_profile_id(db)
    delete_category(db, category_id, profile_id)
