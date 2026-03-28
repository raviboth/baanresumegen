"""Comparison engine: diff a variant against its base targeted resume."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.experience import Experience
from app.models.targeted_resume import TargetedResume
from app.models.variant import Variant
from app.schemas.compare import BulletDiff, CompareResponse


def compare_variant(db: Session, resume_id: int, variant_id: int) -> CompareResponse:
    """Build a structured diff between a base resume and one of its variants.

    Steps:
    1. Load the base targeted_resume with its selected experiences/skills.
    2. Load the variant and its overrides.
    3. Apply overrides to derive the variant's effective content.
    4. Compute and return the diff.
    """

    # ------------------------------------------------------------------
    # 1. Load base targeted resume
    # ------------------------------------------------------------------
    resume = db.query(TargetedResume).filter(TargetedResume.id == resume_id).first()
    if resume is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Targeted resume {resume_id} not found.",
        )

    # ------------------------------------------------------------------
    # 2. Load variant and verify it belongs to this resume
    # ------------------------------------------------------------------
    variant = (
        db.query(Variant)
        .filter(Variant.id == variant_id, Variant.targeted_resume_id == resume_id)
        .first()
    )
    if variant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Variant {variant_id} not found for resume {resume_id}.",
        )

    overrides: dict = variant.overrides or {}

    # ------------------------------------------------------------------
    # 3. Derive effective variant content by applying overrides
    # ------------------------------------------------------------------
    base_experience_ids: list[int] = resume.selected_experience_ids or []
    base_skill_ids: list[int] = resume.selected_skill_ids or []
    base_summary: str | None = None  # summary lives in summary experiences, not as a text field
    base_section_order: list[str] = resume.section_order or []

    variant_experience_ids: list[int] = overrides.get(
        "selected_experience_ids", base_experience_ids
    )
    variant_skill_ids: list[int] = overrides.get(
        "selected_skill_ids", base_skill_ids
    )
    variant_summary: str | None = overrides.get("summary", base_summary)
    variant_section_order: list[str] = overrides.get(
        "section_order", base_section_order
    )

    # bullets overrides: mapping of experience_id (str key in JSON) -> list[str]
    bullet_overrides: dict[str, list[str]] = overrides.get("bullets", {})

    # ------------------------------------------------------------------
    # 4. Compute diff
    # ------------------------------------------------------------------

    # Experience set diff
    base_exp_set = set(base_experience_ids)
    variant_exp_set = set(variant_experience_ids)
    added_experience_ids = sorted(variant_exp_set - base_exp_set)
    removed_experience_ids = sorted(base_exp_set - variant_exp_set)

    # Skill set diff
    base_skill_set = set(base_skill_ids)
    variant_skill_set = set(variant_skill_ids)
    added_skill_ids = sorted(variant_skill_set - base_skill_set)
    removed_skill_ids = sorted(base_skill_set - variant_skill_set)

    # Bullet diffs — only for experiences present in both base and variant
    common_experience_ids = base_exp_set & variant_exp_set
    changed_bullets: list[BulletDiff] = []

    if bullet_overrides and common_experience_ids:
        # Fetch experience rows we need metadata for
        experiences_to_check = [
            eid
            for eid in common_experience_ids
            if str(eid) in bullet_overrides
        ]
        if experiences_to_check:
            exp_rows = (
                db.query(Experience)
                .filter(Experience.id.in_(experiences_to_check))
                .all()
            )
            exp_map = {exp.id: exp for exp in exp_rows}

            for eid in sorted(experiences_to_check):
                exp = exp_map.get(eid)
                if exp is None:
                    continue
                original_bullets: list[str] = exp.bullets or []
                variant_bullets: list[str] = bullet_overrides[str(eid)]
                if original_bullets != variant_bullets:
                    changed_bullets.append(
                        BulletDiff(
                            experience_id=eid,
                            company=exp.company,
                            title=exp.title,
                            base_bullets=original_bullets,
                            variant_bullets=variant_bullets,
                        )
                    )

    # Summary diff — only include if different
    summary_differs = base_summary != variant_summary
    resp_base_summary = base_summary if summary_differs else None
    resp_variant_summary = variant_summary if summary_differs else None

    return CompareResponse(
        changed_bullets=changed_bullets,
        added_experience_ids=added_experience_ids,
        removed_experience_ids=removed_experience_ids,
        added_skill_ids=added_skill_ids,
        removed_skill_ids=removed_skill_ids,
        base_summary=resp_base_summary,
        variant_summary=resp_variant_summary,
        base_section_order=base_section_order,
        variant_section_order=variant_section_order,
    )
