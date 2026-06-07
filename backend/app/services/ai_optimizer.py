"""AI optimization service for rewriting resume content to match job descriptions.

Supports two modes:
- **keyword**: rule-based suggestions using the keyword analyzer
- **ai**: LLM-powered rewriting via an OpenAI-compatible API
"""

import json
import logging
from collections.abc import Sequence

import openai
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.experience import Experience
from app.models.snippet import Snippet
from app.models.targeted_resume import TargetedResume
from app.models.variant import Variant
from app.services.keyword_analyzer import extract_keywords, _collect_resume_text
from app.services.settings import get_settings

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _load_resume_and_variant(
    db: Session,
    resume_id: int | None,
    variant_id: int | None,
) -> tuple[TargetedResume | None, Variant | None]:
    """Load a targeted resume and optional variant from the database."""
    resume: TargetedResume | None = None
    variant: Variant | None = None

    if resume_id is not None:
        resume = (
            db.query(TargetedResume)
            .filter(TargetedResume.id == resume_id)
            .first()
        )
        if resume is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Targeted resume {resume_id} not found.",
            )

    if variant_id is not None:
        query = db.query(Variant).filter(Variant.id == variant_id)
        if resume_id is not None:
            query = query.filter(Variant.targeted_resume_id == resume_id)
        variant = query.first()
        if variant is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Variant {variant_id} not found.",
            )
        # If resume wasn't explicitly provided, load it from the variant
        if resume is None:
            resume = (
                db.query(TargetedResume)
                .filter(TargetedResume.id == variant.targeted_resume_id)
                .first()
            )

    return resume, variant


def _get_experiences(
    db: Session,
    resume: TargetedResume,
    variant: Variant | None,
) -> Sequence[Experience]:
    """Return the selected experiences for the resume/variant."""
    experience_ids: list[int] = list(resume.selected_experience_ids or [])
    if variant and variant.overrides and "selected_experience_ids" in variant.overrides:
        experience_ids = list(variant.overrides["selected_experience_ids"])

    if not experience_ids:
        return []

    return (
        db.query(Experience)
        .filter(Experience.id.in_(experience_ids))
        .all()
    )


def _get_summary(
    db: Session,
    resume: TargetedResume,
    variant: Variant | None,
) -> str:
    """Return the effective summary text from selected summary experiences."""
    # Variant may override summary directly
    if variant and variant.overrides and "summary" in variant.overrides:
        return variant.overrides["summary"]

    # Collect summary from selected experiences with section_type="summary"
    experience_ids: list[int] = list(resume.selected_experience_ids or [])
    if variant and variant.overrides and "selected_experience_ids" in variant.overrides:
        experience_ids = list(variant.overrides["selected_experience_ids"])

    if not experience_ids:
        return ""

    experiences = (
        db.query(Experience)
        .filter(Experience.id.in_(experience_ids), Experience.section_type == "summary")
        .all()
    )
    paragraphs: list[str] = []
    for exp in experiences:
        for bullet in (exp.bullets or []):
            if bullet.strip():
                paragraphs.append(bullet.strip())
    return " ".join(paragraphs)


def _get_llm_config(db: Session) -> tuple[str, str | None, str]:
    """Retrieve and validate the LLM configuration from app settings.

    Returns (base_url, api_key, model).
    """
    try:
        settings = get_settings(db)
    except HTTPException:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="LLM not configured. Set the endpoint URL in Settings.",
        )

    if not settings.llm_base_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="LLM endpoint URL not configured.",
        )
    return settings.llm_base_url, settings.llm_api_key, settings.llm_model


# ---------------------------------------------------------------------------
# Keyword mode (rule-based)
# ---------------------------------------------------------------------------

def _keyword_optimize(
    db: Session,
    resume: TargetedResume | None,
    variant: Variant | None,
    snippet: Snippet | None,
    job_description: str,
) -> dict:
    """Generate rule-based suggestions by appending missing keywords."""
    result: dict = {
        "mode": "keyword",
        "bullet_suggestions": [],
        "summary_suggestion": None,
        "snippet_suggestion": None,
    }

    jd_keywords = extract_keywords(job_description)
    if not jd_keywords:
        return result

    # Build the set of resume text keywords already present
    if resume is not None:
        resume_text = _collect_resume_text(db, resume, variant).lower()
    else:
        resume_text = ""

    missing = [kw for kw in jd_keywords if kw not in resume_text]
    if not missing:
        return result

    # --- Bullet suggestions ---
    if resume is not None:
        experiences = _get_experiences(db, resume, variant)
        for exp in experiences:
            if not exp.bullets:
                continue
            for idx, bullet in enumerate(exp.bullets):
                bullet_lower = bullet.lower()
                relevant = [kw for kw in missing if kw not in bullet_lower]
                if relevant:
                    # Append up to 3 relevant keywords
                    appended = ", ".join(relevant[:3])
                    suggested = f"{bullet.rstrip('.')} -- leveraging {appended}."
                    result["bullet_suggestions"].append({
                        "experience_id": exp.id,
                        "bullet_index": idx,
                        "original": bullet,
                        "suggested": suggested,
                    })

    # --- Summary suggestion ---
    if resume is not None:
        summary = _get_summary(db, resume, variant)
        if summary:
            summary_lower = summary.lower()
            summary_missing = [kw for kw in missing if kw not in summary_lower]
            if summary_missing:
                appended = ", ".join(summary_missing[:5])
                result["summary_suggestion"] = {
                    "original": summary,
                    "suggested": f"{summary.rstrip('.')}. Skilled in {appended}.",
                }
        else:
            # No summary yet -- suggest one from missing keywords
            appended = ", ".join(missing[:8])
            result["summary_suggestion"] = {
                "original": None,
                "suggested": (
                    f"Experienced professional with expertise in {appended}."
                ),
            }

    # --- Snippet suggestion ---
    if snippet is not None:
        snippet_lower = snippet.content.lower()
        snippet_missing = [kw for kw in missing if kw not in snippet_lower]
        if snippet_missing:
            appended = ", ".join(snippet_missing[:3])
            result["snippet_suggestion"] = {
                "original": snippet.content,
                "suggested": f"{snippet.content.rstrip('.')} -- incorporating {appended}.",
            }

    return result


# ---------------------------------------------------------------------------
# AI mode (OpenAI-compatible API)
# ---------------------------------------------------------------------------

def _build_ai_prompt(
    experiences: Sequence[Experience],
    summary: str,
    job_description: str,
    snippet: Snippet | None,
) -> str:
    """Build the prompt for the LLM."""
    bullets_section = ""
    for exp in experiences:
        if not exp.bullets:
            continue
        bullets_section += f"\n### {exp.title} at {exp.company} (experience_id={exp.id})\n"
        for idx, bullet in enumerate(exp.bullets):
            bullets_section += f"  [{idx}] {bullet}\n"

    snippet_section = ""
    if snippet is not None:
        snippet_section = f"""
### Snippet (snippet_id={snippet.id})
Title: {snippet.title}
Content: {snippet.content}
"""

    return f"""You are a professional resume writer. Your task is to reword resume content
to better match a target job description while keeping the factual claims intact.

## Job Description
{job_description}

## Current Resume Content

### Professional Summary
{summary or "(no summary yet)"}

## Experience Bullets
{bullets_section}

{snippet_section}

## Instructions
1. For each experience bullet, suggest a reworded version that naturally incorporates
   relevant keywords and phrasing from the job description. Preserve the factual content.
2. Suggest a professional summary (reworded or new) that aligns with the job description.
3. If a snippet is provided, suggest a reworded version.
4. Return ONLY valid JSON (no markdown fences) with this exact structure:

{{
  "bullet_suggestions": [
    {{"experience_id": <int>, "bullet_index": <int>, "original": "<text>", "suggested": "<text>"}}
  ],
  "summary_suggestion": {{"original": "<text or null>", "suggested": "<text>"}},
  "snippet_suggestion": {{"original": "<text or null>", "suggested": "<text>"}} or null
}}

Return ONLY the JSON object, no other text."""


def _ai_optimize(
    db: Session,
    resume: TargetedResume | None,
    variant: Variant | None,
    snippet: Snippet | None,
    job_description: str,
) -> dict:
    """Generate AI-powered suggestions using an OpenAI-compatible LLM."""
    base_url, api_key, model = _get_llm_config(db)

    # Gather content
    experiences: Sequence[Experience] = []
    summary = ""
    if resume is not None:
        experiences = _get_experiences(db, resume, variant)
        summary = _get_summary(db, resume, variant)

    prompt = _build_ai_prompt(experiences, summary, job_description, snippet)

    try:
        client = openai.OpenAI(base_url=base_url, api_key=api_key or "unused")
        response = client.chat.completions.create(
            model=model,
            max_tokens=4096,
            temperature=0.3,
            messages=[{"role": "user", "content": prompt}],
        )
    except openai.AuthenticationError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"LLM authentication failed: {exc}",
        )
    except openai.APIConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Could not connect to LLM at {base_url}: {exc}",
        )
    except openai.APIError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"LLM API error: {exc}",
        )

    # Parse the response
    raw_text = response.choices[0].message.content.strip()

    # Strip markdown code fences if the model included them
    if raw_text.startswith("```"):
        lines = raw_text.split("\n")
        lines = [l for l in lines if not l.strip().startswith("```")]
        raw_text = "\n".join(lines).strip()

    try:
        parsed = json.loads(raw_text)
    except json.JSONDecodeError:
        logger.warning("Failed to parse LLM response as JSON: %s", raw_text[:500])
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="LLM returned invalid JSON. Please try again.",
        )

    return {
        "mode": "ai",
        "bullet_suggestions": parsed.get("bullet_suggestions", []),
        "summary_suggestion": parsed.get("summary_suggestion"),
        "snippet_suggestion": parsed.get("snippet_suggestion"),
    }


# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------

def optimize(
    db: Session,
    resume_id: int | None = None,
    variant_id: int | None = None,
    snippet_id: int | None = None,
    job_description: str = "",
    mode: str = "keyword",
) -> dict:
    """Run optimization and return suggestion diffs.

    Parameters
    ----------
    db:
        SQLAlchemy session.
    resume_id:
        Optional targeted resume ID.
    variant_id:
        Optional variant ID (implies resume context).
    snippet_id:
        Optional snippet to optimize.
    job_description:
        The target job description text.
    mode:
        ``"keyword"`` for rule-based or ``"ai"`` for LLM-powered.

    Returns
    -------
    dict
        Matches the ``OptimizeResponse`` schema.
    """
    resume, variant = _load_resume_and_variant(db, resume_id, variant_id)

    # Load snippet if requested
    snippet: Snippet | None = None
    if snippet_id is not None:
        snippet = db.query(Snippet).filter(Snippet.id == snippet_id).first()
        if snippet is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Snippet {snippet_id} not found.",
            )

    if mode == "ai":
        return _ai_optimize(db, resume, variant, snippet, job_description)
    else:
        return _keyword_optimize(db, resume, variant, snippet, job_description)
