"""Pydantic schemas for the variant comparison endpoint."""

from pydantic import BaseModel


class BulletDiff(BaseModel):
    """Diff for a single experience's bullets between base and variant."""

    experience_id: int
    company: str
    title: str
    base_bullets: list[str]
    variant_bullets: list[str]


class CompareResponse(BaseModel):
    """Full diff between a base targeted resume and one of its variants."""

    changed_bullets: list[BulletDiff]
    added_experience_ids: list[int]
    removed_experience_ids: list[int]
    added_skill_ids: list[int]
    removed_skill_ids: list[int]
    base_summary: str | None = None
    variant_summary: str | None = None
    base_section_order: list[str]
    variant_section_order: list[str]
