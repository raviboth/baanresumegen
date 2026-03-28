"""Service layer for full database export and import."""

from datetime import datetime
from typing import Any

from sqlalchemy import inspect
from sqlalchemy.orm import Session

from app.models import (
    AppSettings,
    Experience,
    Profile,
    SkillCategory,
    SkillPool,
    Snippet,
    SnippetCategory,
    TargetedResume,
    Template,
    Variant,
)


def _row_to_dict(row: Any) -> dict[str, Any]:
    """Convert a SQLAlchemy model instance to a plain dict.

    Datetime values are serialised as ISO-8601 strings.
    JSON columns are kept as native Python objects (dicts / lists).
    Relationship attributes are excluded.
    """
    mapper = inspect(type(row))
    result: dict[str, Any] = {}
    for col in mapper.column_attrs:
        value = getattr(row, col.key)
        if isinstance(value, datetime):
            value = value.isoformat()
        result[col.key] = value
    return result


def export_all(db: Session) -> dict[str, Any]:
    """Export the entire database as a JSON-serialisable dict."""
    profiles = [_row_to_dict(r) for r in db.query(Profile).all()]
    experiences = [_row_to_dict(r) for r in db.query(Experience).all()]
    skills = [_row_to_dict(r) for r in db.query(Skill).all()]
    skill_pool = [_row_to_dict(r) for r in db.query(SkillPool).all()]
    skill_categories_data = [_row_to_dict(r) for r in db.query(SkillCategory).all()]
    templates = [_row_to_dict(r) for r in db.query(Template).all()]
    targeted_resumes = [_row_to_dict(r) for r in db.query(TargetedResume).all()]
    variants = [_row_to_dict(r) for r in db.query(Variant).all()]
    snippet_categories = [_row_to_dict(r) for r in db.query(SnippetCategory).all()]
    snippets = [_row_to_dict(r) for r in db.query(Snippet).all()]

    settings_row = db.query(AppSettings).first()
    app_settings = _row_to_dict(settings_row) if settings_row else None

    return {
        "version": "1.0",
        "exported_at": datetime.utcnow().isoformat(),
        "profiles": profiles,
        "experiences": experiences,
        "skills": skills,
        "skill_pool": skill_pool,
        "skill_categories": skill_categories_data,
        "templates": templates,
        "targeted_resumes": targeted_resumes,
        "variants": variants,
        "snippet_categories": snippet_categories,
        "snippets": snippets,
        "app_settings": app_settings,
    }


def _parse_datetime(value: Any) -> Any:
    """Parse an ISO-8601 string back to a datetime, if applicable."""
    if isinstance(value, str):
        try:
            return datetime.fromisoformat(value)
        except (ValueError, TypeError):
            return value
    return value


# Column names that hold datetime values, per model.  We pre-compute this so
# the import loop can cheaply decide which values need parsing.
_DATETIME_COLUMNS: dict[type, set[str]] = {}


def _get_datetime_columns(model_cls: type) -> set[str]:
    """Return the set of column attribute names whose type is DateTime."""
    if model_cls not in _DATETIME_COLUMNS:
        mapper = inspect(model_cls)
        cols: set[str] = set()
        for col_attr in mapper.column_attrs:
            for col in col_attr.columns:
                if hasattr(col.type, "impl"):
                    # Handles TypeDecorator wrappers
                    check_type = col.type.impl
                else:
                    check_type = col.type
                type_name = type(check_type).__name__
                if type_name in ("DateTime", "DATETIME", "TIMESTAMP"):
                    cols.add(col_attr.key)
        _DATETIME_COLUMNS[model_cls] = cols
    return _DATETIME_COLUMNS[model_cls]


def _insert_rows(db: Session, model_cls: type, rows: list[dict[str, Any]]) -> int:
    """Bulk-insert rows for a given model, preserving original IDs."""
    dt_cols = _get_datetime_columns(model_cls)
    for row_data in rows:
        for key in dt_cols:
            if key in row_data:
                row_data[key] = _parse_datetime(row_data[key])
        obj = model_cls(**row_data)
        db.add(obj)
    db.flush()
    return len(rows)


def import_all(db: Session, data: dict[str, Any]) -> dict[str, int]:
    """Import a full database dump, replacing all existing data.

    The *data* dict must contain a ``"version"`` key.  All existing rows are
    deleted (in reverse-FK order) before the new rows are inserted so that
    foreign-key constraints are never violated.

    Returns a dict mapping table names to the number of rows imported.
    """
    if "version" not in data:
        raise ValueError("Import payload must contain a 'version' key.")

    # --- delete in reverse FK order ---
    db.query(Variant).delete()
    db.query(TargetedResume).delete()
    db.query(Snippet).delete()
    db.query(SnippetCategory).delete()
    db.query(Template).delete()
    db.query(SkillCategory).delete()
    db.query(SkillPool).delete()
    db.query(Skill).delete()
    db.query(Experience).delete()
    db.query(AppSettings).delete()
    db.query(Profile).delete()
    db.flush()

    counts: dict[str, int] = {}

    # --- insert in FK order ---
    counts["profiles"] = _insert_rows(db, Profile, data.get("profiles", []))
    counts["experiences"] = _insert_rows(db, Experience, data.get("experiences", []))
    counts["skills"] = _insert_rows(db, Skill, data.get("skills", []))
    counts["skill_pool"] = _insert_rows(db, SkillPool, data.get("skill_pool", []))
    counts["skill_categories"] = _insert_rows(db, SkillCategory, data.get("skill_categories", []))
    counts["templates"] = _insert_rows(db, Template, data.get("templates", []))
    counts["targeted_resumes"] = _insert_rows(
        db, TargetedResume, data.get("targeted_resumes", [])
    )
    counts["variants"] = _insert_rows(db, Variant, data.get("variants", []))
    counts["snippet_categories"] = _insert_rows(
        db, SnippetCategory, data.get("snippet_categories", [])
    )
    counts["snippets"] = _insert_rows(db, Snippet, data.get("snippets", []))

    # --- restore app_settings ---
    settings_data = data.get("app_settings")
    if settings_data:
        dt_cols = _get_datetime_columns(AppSettings)
        for key in dt_cols:
            if key in settings_data:
                settings_data[key] = _parse_datetime(settings_data[key])
        db.add(AppSettings(**settings_data))
        counts["app_settings"] = 1
    else:
        counts["app_settings"] = 0

    db.commit()
    return counts
