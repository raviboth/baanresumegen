"""Soft referential integrity checks for BaanResumeGen.

These checks are non-blocking: they return warning messages about orphaned
references (IDs that point to rows which no longer exist) but never raise
exceptions. The API layer attaches these warnings to responses so the
frontend can surface them to the user.
"""

from sqlalchemy.orm import Session

from app.models.experience import Experience
from app.models.skill_category import SkillCategory
from app.models.skill_pool import SkillPool
from app.models.targeted_resume import TargetedResume
from app.models.snippet import Snippet
from app.models.variant import Variant


def _existing_ids(db: Session, model, ids: list[int]) -> set[int]:
    """Return the subset of *ids* that actually exist in the given table."""
    if not ids:
        return set()
    rows = (
        db.query(model.id)
        .filter(model.id.in_(ids))
        .all()
    )
    return {row[0] for row in rows}


def check_resume_references(db: Session, resume: TargetedResume) -> dict:
    """Check selected_experience_ids and selected_skill_ids on a resume.

    Returns a dict with valid/orphaned ID lists and human-readable warnings.
    """
    exp_ids = resume.selected_experience_ids or []
    skill_ids = resume.selected_skill_ids or []

    valid_exp = _existing_ids(db, Experience, exp_ids)
    valid_skill = _existing_ids(db, SkillCategory, skill_ids)

    orphaned_exp = [eid for eid in exp_ids if eid not in valid_exp]
    orphaned_skill = [sid for sid in skill_ids if sid not in valid_skill]

    warnings: list[str] = []
    if orphaned_exp:
        count = len(orphaned_exp)
        noun = "experience" if count == 1 else "experiences"
        warnings.append(
            f"{count} {noun} referenced by this resume no longer exist"
        )
    if orphaned_skill:
        count = len(orphaned_skill)
        noun = "skill" if count == 1 else "skills"
        warnings.append(
            f"{count} {noun} referenced by this resume no longer exist"
        )

    return {
        "valid_experience_ids": sorted(valid_exp),
        "orphaned_experience_ids": orphaned_exp,
        "valid_skill_ids": sorted(valid_skill),
        "orphaned_skill_ids": orphaned_skill,
        "warnings": warnings,
    }


def check_snippet_references(db: Session, snippet: Snippet) -> dict:
    """Check linked_experience_ids and linked_skill_ids on a snippet.

    Returns a dict with valid/orphaned ID lists and human-readable warnings.
    """
    exp_ids = snippet.linked_experience_ids or []
    skill_ids = snippet.linked_skill_ids or []

    valid_exp = _existing_ids(db, Experience, exp_ids)
    valid_skill = _existing_ids(db, SkillCategory, skill_ids)

    orphaned_exp = [eid for eid in exp_ids if eid not in valid_exp]
    orphaned_skill = [sid for sid in skill_ids if sid not in valid_skill]

    warnings: list[str] = []
    if orphaned_exp:
        count = len(orphaned_exp)
        noun = "experience" if count == 1 else "experiences"
        warnings.append(
            f"{count} {noun} linked to this snippet no longer exist"
        )
    if orphaned_skill:
        count = len(orphaned_skill)
        noun = "skill" if count == 1 else "skills"
        warnings.append(
            f"{count} {noun} linked to this snippet no longer exist"
        )

    return {
        "valid_experience_ids": sorted(valid_exp),
        "orphaned_experience_ids": orphaned_exp,
        "valid_skill_ids": sorted(valid_skill),
        "orphaned_skill_ids": orphaned_skill,
        "warnings": warnings,
    }


def check_variant_references(
    db: Session, variant: Variant, resume: TargetedResume
) -> dict:
    """Check experience/skill IDs in variant overrides against the database.

    The overrides JSON may contain keys like ``selected_experience_ids`` or
    ``selected_skill_ids`` that override the parent resume's selections.
    This function validates those override IDs if present, and falls back
    to checking the parent resume's IDs otherwise.

    Returns a dict with valid/orphaned ID lists and human-readable warnings.
    """
    overrides = variant.overrides or {}

    # Use override IDs if present, otherwise fall back to resume IDs
    exp_ids = overrides.get(
        "selected_experience_ids",
        resume.selected_experience_ids or [],
    )
    skill_ids = overrides.get(
        "selected_skill_ids",
        resume.selected_skill_ids or [],
    )

    # Normalise to list[int]
    exp_ids = exp_ids if isinstance(exp_ids, list) else []
    skill_ids = skill_ids if isinstance(skill_ids, list) else []

    valid_exp = _existing_ids(db, Experience, exp_ids)
    valid_skill = _existing_ids(db, SkillCategory, skill_ids)

    orphaned_exp = [eid for eid in exp_ids if eid not in valid_exp]
    orphaned_skill = [sid for sid in skill_ids if sid not in valid_skill]

    warnings: list[str] = []
    if orphaned_exp:
        count = len(orphaned_exp)
        noun = "experience" if count == 1 else "experiences"
        warnings.append(
            f"{count} {noun} referenced by this variant no longer exist"
        )
    if orphaned_skill:
        count = len(orphaned_skill)
        noun = "skill" if count == 1 else "skills"
        warnings.append(
            f"{count} {noun} referenced by this variant no longer exist"
        )

    return {
        "valid_experience_ids": sorted(valid_exp),
        "orphaned_experience_ids": orphaned_exp,
        "valid_skill_ids": sorted(valid_skill),
        "orphaned_skill_ids": orphaned_skill,
        "warnings": warnings,
    }
