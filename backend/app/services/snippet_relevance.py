"""Snippet relevance scoring engine for BaanResumeGen.

Given a job description, scores and ranks snippets from the active profile
based on keyword overlap across tags, content, linked experiences, and
linked skills.
"""

from collections.abc import Sequence

from sqlalchemy.orm import Session

from app.models.experience import Experience
from app.models.skill_pool import SkillPool
from app.models.snippet import Snippet
from app.models.snippet_category import SnippetCategory
from app.services.common import get_active_profile_id
from app.services.keyword_analyzer import extract_keywords


# ---------------------------------------------------------------------------
# Weights for each scoring dimension
# ---------------------------------------------------------------------------
WEIGHT_TAG_OVERLAP = 2.0
WEIGHT_CONTENT_OVERLAP = 1.0
WEIGHT_EXPERIENCE_MATCH = 1.5
WEIGHT_SKILL_MATCH = 1.0


def _keyword_in_text(keyword: str, text: str) -> bool:
    """Case-insensitive check whether *keyword* appears in *text*."""
    return keyword in text.lower()


def find_relevant_snippets(
    db: Session,
    job_description: str,
    limit: int = 10,
) -> list[dict]:
    """Score and rank snippets against a job description.

    Returns up to *limit* snippet dicts sorted by descending match score,
    excluding any snippets with a score of zero.
    """
    keywords = extract_keywords(job_description)
    if not keywords:
        return []

    profile_id = get_active_profile_id(db)

    # Load all snippets for the active profile
    snippets: Sequence[Snippet] = (
        db.query(Snippet)
        .filter(Snippet.profile_id == profile_id)
        .all()
    )

    if not snippets:
        return []

    # Pre-fetch experiences and skills that may be linked
    all_experience_ids: set[int] = set()
    all_skill_ids: set[int] = set()
    for snippet in snippets:
        if snippet.linked_experience_ids:
            all_experience_ids.update(snippet.linked_experience_ids)
        if snippet.linked_skill_ids:
            all_skill_ids.update(snippet.linked_skill_ids)

    experiences_by_id: dict[int, Experience] = {}
    if all_experience_ids:
        exps: Sequence[Experience] = (
            db.query(Experience)
            .filter(Experience.id.in_(list(all_experience_ids)))
            .all()
        )
        experiences_by_id = {e.id: e for e in exps}

    skills_by_id: dict[int, SkillPool] = {}
    if all_skill_ids:
        skls: Sequence[SkillPool] = (
            db.query(SkillPool)
            .filter(SkillPool.id.in_(list(all_skill_ids)))
            .all()
        )
        skills_by_id = {s.id: s for s in skls}

    # Build a category name lookup
    category_ids = {s.category_id for s in snippets if s.category_id is not None}
    category_names: dict[int, str] = {}
    if category_ids:
        cats: Sequence[SnippetCategory] = (
            db.query(SnippetCategory)
            .filter(SnippetCategory.id.in_(list(category_ids)))
            .all()
        )
        category_names = {c.id: c.name for c in cats}

    # Score each snippet
    keyword_set = set(keywords)
    results: list[dict] = []

    for snippet in snippets:
        score = 0.0
        matched_keywords: set[str] = set()

        snippet_tags_lower: list[str] = [
            t.lower() for t in (snippet.tags or [])
        ]
        content_lower = (snippet.content or "").lower()

        # 1. Tag overlap (weight 2)
        for kw in keyword_set:
            if kw in snippet_tags_lower:
                score += WEIGHT_TAG_OVERLAP
                matched_keywords.add(kw)

        # 2. Content overlap (weight 1)
        for kw in keyword_set:
            if _keyword_in_text(kw, content_lower):
                score += WEIGHT_CONTENT_OVERLAP
                matched_keywords.add(kw)

        # 3. Linked experience match (weight 1.5)
        if snippet.linked_experience_ids:
            for exp_id in snippet.linked_experience_ids:
                exp = experiences_by_id.get(exp_id)
                if exp is None:
                    continue
                # Build searchable text from experience
                exp_parts: list[str] = []
                if exp.bullets:
                    exp_parts.extend(exp.bullets)
                if exp.tags:
                    exp_parts.extend(exp.tags)
                exp_text = " ".join(exp_parts).lower()
                for kw in keyword_set:
                    if kw in exp_text:
                        score += WEIGHT_EXPERIENCE_MATCH
                        matched_keywords.add(kw)

        # 4. Linked skill match (weight 1)
        if snippet.linked_skill_ids:
            for skill_id in snippet.linked_skill_ids:
                skill = skills_by_id.get(skill_id)
                if skill is None:
                    continue
                skill_name_lower = skill.name.lower()
                for kw in keyword_set:
                    if kw == skill_name_lower or kw in skill_name_lower:
                        score += WEIGHT_SKILL_MATCH
                        matched_keywords.add(kw)

        if score > 0:
            results.append(
                {
                    "snippet_id": snippet.id,
                    "title": snippet.title,
                    "content": snippet.content,
                    "tags": snippet.tags or [],
                    "category_name": category_names.get(snippet.category_id, "")
                    if snippet.category_id
                    else "",
                    "match_score": round(score, 2),
                    "matched_keywords": sorted(matched_keywords),
                }
            )

    # Sort by score descending, then by title for stable ordering
    results.sort(key=lambda r: (-r["match_score"], r["title"]))

    return results[:limit]
