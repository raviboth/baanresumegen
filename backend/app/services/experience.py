"""Service layer for Experience CRUD operations."""

import csv
import io
import json
from typing import Literal

from sqlalchemy import cast, or_, String, text
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.experience import Experience
from app.schemas.experience import ExperienceCreate, ExperienceUpdate


def get_experiences(
    db: Session,
    profile_id: int,
    tags: list[str] | None = None,
    section_type: str | None = None,
    search: str | None = None,
) -> list[Experience]:
    """List experiences for a profile with optional filters."""
    query = db.query(Experience).filter(Experience.profile_id == profile_id)

    if section_type is not None:
        query = query.filter(Experience.section_type == section_type)

    if tags:
        # Match experiences where ANY tag in the filter list appears in the
        # experience's tags JSON array.  SQLite stores JSON arrays as text,
        # so we use json_each to unnest and check membership.
        tag_placeholders = ", ".join(f":tag_{i}" for i in range(len(tags)))
        tag_params = {f"tag_{i}": t for i, t in enumerate(tags)}

        tag_filter = text(
            f"EXISTS ("
            f"  SELECT 1 FROM json_each(experiences.tags) AS je"
            f"  WHERE je.value IN ({tag_placeholders})"
            f")"
        )
        query = query.filter(tag_filter).params(**tag_params)

    if search:
        # Case-insensitive substring match on company, title, or any bullet.
        # Bullets are stored as a JSON array in SQLite, so we cast to text
        # and search the serialised string.
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Experience.company.ilike(pattern),
                Experience.title.ilike(pattern),
                cast(Experience.bullets, String).ilike(pattern),
            )
        )

    return query.order_by(Experience.id).all()


def get_experience(
    db: Session, experience_id: int, profile_id: int
) -> Experience:
    """Get a single experience by ID, scoped to profile."""
    exp = (
        db.query(Experience)
        .filter(Experience.id == experience_id, Experience.profile_id == profile_id)
        .first()
    )
    if exp is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Experience {experience_id} not found.",
        )
    return exp


def create_experience(
    db: Session, profile_id: int, data: ExperienceCreate
) -> Experience:
    """Create a new experience, forcing the active profile_id."""
    exp = Experience(
        profile_id=profile_id,
        company=data.company,
        title=data.title,
        start_date=data.start_date,
        end_date=data.end_date,
        status=data.status,
        gpa=data.gpa,
        bullets=data.bullets,
        tags=data.tags,
        section_type=data.section_type,
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)
    return exp


def update_experience(
    db: Session,
    experience_id: int,
    profile_id: int,
    data: ExperienceUpdate,
) -> Experience:
    """Partial-update an experience."""
    exp = get_experience(db, experience_id, profile_id)

    update_data = data.model_dump(exclude_unset=True)
    # Never allow callers to move an experience to another profile via update
    update_data.pop("profile_id", None)

    for field, value in update_data.items():
        setattr(exp, field, value)

    db.commit()
    db.refresh(exp)
    return exp


def delete_experience(
    db: Session, experience_id: int, profile_id: int
) -> None:
    """Delete an experience."""
    exp = get_experience(db, experience_id, profile_id)
    db.delete(exp)
    db.commit()


def bulk_import_experiences(
    db: Session, profile_id: int, items: list[ExperienceCreate]
) -> int:
    """Import a list of experiences, return count of created rows."""
    created = 0
    for item in items:
        exp = Experience(
            profile_id=profile_id,
            company=item.company,
            title=item.title,
            start_date=item.start_date,
            end_date=item.end_date,
            status=item.status,
            gpa=item.gpa,
            bullets=item.bullets,
            tags=item.tags,
            section_type=item.section_type,
        )
        db.add(exp)
        created += 1
    db.commit()
    return created


def bulk_export_experiences(
    db: Session,
    profile_id: int,
    fmt: Literal["json", "csv"] = "json",
) -> str | list[dict]:
    """Export all experiences for a profile as JSON list or CSV string."""
    experiences = (
        db.query(Experience)
        .filter(Experience.profile_id == profile_id)
        .order_by(Experience.id)
        .all()
    )

    rows = []
    for exp in experiences:
        rows.append(
            {
                "id": exp.id,
                "profile_id": exp.profile_id,
                "company": exp.company,
                "title": exp.title,
                "start_date": exp.start_date,
                "end_date": exp.end_date,
                "status": exp.status,
                "gpa": exp.gpa,
                "bullets": exp.bullets,
                "tags": exp.tags,
                "section_type": exp.section_type,
                "created_at": exp.created_at.isoformat() if exp.created_at else None,
                "updated_at": exp.updated_at.isoformat() if exp.updated_at else None,
            }
        )

    if fmt == "json":
        return rows

    # CSV: bullets and tags are serialised as JSON strings
    if not rows:
        return ""

    output = io.StringIO()
    fieldnames = list(rows[0].keys())
    writer = csv.DictWriter(output, fieldnames=fieldnames)
    writer.writeheader()
    for row in rows:
        csv_row = dict(row)
        csv_row["bullets"] = json.dumps(csv_row["bullets"]) if csv_row["bullets"] else ""
        csv_row["tags"] = json.dumps(csv_row["tags"]) if csv_row["tags"] else ""
        writer.writerow(csv_row)

    return output.getvalue()
