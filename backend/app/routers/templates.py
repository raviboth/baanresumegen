"""CRUD API router for Templates."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.common import ListResponse
from app.schemas.template import (
    TemplateCreate,
    TemplateResponse,
    TemplateSummary,
    TemplateUpdate,
)
from app.services.common import get_active_profile_id
from app.services.template import (
    create_template,
    delete_template,
    get_template,
    get_templates,
    update_template,
)

router = APIRouter(prefix="/api/templates", tags=["templates"])


@router.get(
    "",
    response_model=ListResponse[TemplateResponse] | ListResponse[TemplateSummary],
)
def list_templates(
    include_content: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    """List all templates for the active profile.

    Set `include_content=false` to omit html_content and css_content
    for lighter payloads.
    """
    profile_id = get_active_profile_id(db)
    templates = get_templates(db, profile_id)

    if include_content:
        items = [TemplateResponse.model_validate(t) for t in templates]
    else:
        items = [TemplateSummary.model_validate(t) for t in templates]

    return {"items": items, "count": len(items)}


@router.get("/{template_id}", response_model=TemplateResponse)
def read_template(template_id: int, db: Session = Depends(get_db)):
    """Get a single template by id including full html_content and css_content."""
    profile_id = get_active_profile_id(db)
    return get_template(db, template_id, profile_id)


@router.post("", response_model=TemplateResponse, status_code=status.HTTP_201_CREATED)
def create(data: TemplateCreate, db: Session = Depends(get_db)):
    """Create a new template for the active profile."""
    profile_id = get_active_profile_id(db)
    return create_template(db, profile_id, data)


@router.put("/{template_id}", response_model=TemplateResponse)
def update(template_id: int, data: TemplateUpdate, db: Session = Depends(get_db)):
    """Update an existing template."""
    profile_id = get_active_profile_id(db)
    return update_template(db, template_id, profile_id, data)


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(template_id: int, db: Session = Depends(get_db)):
    """Delete a template by id."""
    profile_id = get_active_profile_id(db)
    delete_template(db, template_id, profile_id)
