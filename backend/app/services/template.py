"""Service layer for Template CRUD operations."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.template import Template
from app.schemas.template import TemplateCreate, TemplateUpdate


def get_templates(db: Session, profile_id: int) -> list[Template]:
    """Return all templates belonging to the given profile."""
    return (
        db.query(Template)
        .filter(Template.profile_id == profile_id)
        .order_by(Template.updated_at.desc())
        .all()
    )


def get_template(db: Session, template_id: int, profile_id: int) -> Template:
    """Return a single template by id, scoped to the active profile.

    Raises 404 if not found or does not belong to the profile.
    """
    template = (
        db.query(Template)
        .filter(Template.id == template_id, Template.profile_id == profile_id)
        .first()
    )
    if template is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Template {template_id} not found.",
        )
    return template


def create_template(
    db: Session, profile_id: int, data: TemplateCreate
) -> Template:
    """Create a new template for the given profile."""
    template = Template(
        profile_id=profile_id,
        name=data.name,
        html_content=data.html_content,
        css_content=data.css_content,
        description=data.description,
    )
    db.add(template)
    db.commit()
    db.refresh(template)
    return template


def update_template(
    db: Session, template_id: int, profile_id: int, data: TemplateUpdate
) -> Template:
    """Update an existing template. Only provided fields are changed.

    Raises 404 if not found or does not belong to the profile.
    """
    template = get_template(db, template_id, profile_id)

    update_data = data.model_dump(exclude_unset=True)
    # Prevent changing the owning profile through update
    update_data.pop("profile_id", None)

    for field, value in update_data.items():
        setattr(template, field, value)

    db.commit()
    db.refresh(template)
    return template


def delete_template(db: Session, template_id: int, profile_id: int) -> None:
    """Delete a template by id.

    Raises 404 if not found or does not belong to the profile.
    """
    template = get_template(db, template_id, profile_id)
    db.delete(template)
    db.commit()
