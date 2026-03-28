"""HTML-to-PDF rendering pipeline for BaanResumeGen.

Compiles a targeted resume (with optional variant overrides) into a PDF
by rendering a Jinja2 HTML template and converting it via WeasyPrint.
"""

from __future__ import annotations

import copy
import logging
from collections import OrderedDict
from datetime import datetime

import jinja2

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.experience import Experience
from app.models.profile import Profile
from app.models.skill_category import SkillCategory
from app.models.skill_pool import SkillPool
from app.models.targeted_resume import TargetedResume
from app.models.template import Template
from app.models.variant import Variant
from app.services.common import get_active_profile_id

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------


def compile_resume(
    db: Session,
    resume_id: int,
    variant_id: int | None = None,
    html_only: bool = False,
) -> bytes:
    """Compile a targeted resume into PDF bytes (or HTML if html_only=True).

    Steps:
      1. Load targeted resume (profile-scoped)
      2. Load template (html + css)
      3. Resolve experiences and skills
      4. Build template context
      5. Optionally apply variant overrides
      6. Render HTML via Jinja2
      7. Convert to PDF via WeasyPrint (unless html_only)

    Returns the raw PDF bytes or UTF-8 HTML bytes.
    """

    profile_id = get_active_profile_id(db)

    # 1 -- Load targeted resume
    resume = (
        db.query(TargetedResume)
        .filter(
            TargetedResume.id == resume_id,
            TargetedResume.profile_id == profile_id,
        )
        .first()
    )
    if resume is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Targeted resume {resume_id} not found.",
        )

    # 2 -- Load template
    template = db.query(Template).filter(Template.id == resume.template_id).first()
    if template is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Template {resume.template_id} not found.",
        )

    # 3 -- Load profile for header fallback
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Profile {profile_id} not found.",
        )

    # 4 -- Resolve selected experiences
    selected_exp_ids: list[int] = resume.selected_experience_ids or []
    experiences: list[Experience] = []
    if selected_exp_ids:
        experiences = (
            db.query(Experience)
            .filter(Experience.id.in_(selected_exp_ids))
            .all()
        )

    # Group experiences by section_type, preserving selection order.
    # Summary-type experiences are collected separately — their bullets
    # become the resume summary text.
    exp_by_id = {e.id: e for e in experiences}
    sections: dict[str, list[dict]] = {}
    summary_paragraphs: list[str] = []
    summary_section_title: str | None = None
    for eid in selected_exp_ids:
        exp = exp_by_id.get(eid)
        if exp is None:
            continue  # skip missing IDs gracefully

        if exp.section_type == "summary":
            # The company field stores the desired section title
            # (e.g. "Summary", "Objective", or empty to hide)
            if summary_section_title is None and exp.company:
                summary_section_title = exp.company.strip() or None
            for bullet in (exp.bullets or []):
                if bullet.strip():
                    summary_paragraphs.append(bullet.strip())
            continue

        section_key = exp.section_type
        if section_key not in sections:
            sections[section_key] = []
        sections[section_key].append(
            {
                "company": exp.company,
                "title": exp.title,
                "date_range": _format_date_range(exp.start_date, exp.end_date, exp.status),
                "bullets": exp.bullets or [],
                "gpa": exp.gpa,
            }
        )

    # 5 -- Resolve selected skill categories
    selected_skill_ids: list[int] = resume.selected_skill_ids or []
    skills_grouped: list[dict] = []
    if selected_skill_ids:
        cat_rows = (
            db.query(SkillCategory)
            .filter(SkillCategory.id.in_(selected_skill_ids))
            .all()
        )
        cat_by_id = {c.id: c for c in cat_rows}
        # Collect all referenced pool skill IDs for a single query
        all_pool_ids: set[int] = set()
        for cid in selected_skill_ids:
            cat = cat_by_id.get(cid)
            if cat and cat.skill_ids:
                all_pool_ids.update(cat.skill_ids)
        pool_by_id: dict[int, SkillPool] = {}
        if all_pool_ids:
            pool_rows = db.query(SkillPool).filter(SkillPool.id.in_(all_pool_ids)).all()
            pool_by_id = {p.id: p for p in pool_rows}
        # Build grouped skills preserving selection order
        for cid in selected_skill_ids:
            cat = cat_by_id.get(cid)
            if cat is None:
                continue
            items = [
                pool_by_id[pid].name
                for pid in (cat.skill_ids or [])
                if pid in pool_by_id
            ]
            if items:
                skills_grouped.append({"category": cat.display_title, "items": items})

    # 6 -- Build header data always from the live profile
    from app.services.targeted_resume import _build_header_info
    header_info: dict = _build_header_info(profile)
    name = header_info["name"]
    email = header_info.get("email")
    phone = header_info.get("phone")
    links = header_info.get("links") or []
    subtitle = header_info.get("subtitle", "")

    # 7 -- Section order
    section_order: list[str] = resume.section_order or ["summary", "work", "education", "skills"]

    # 8 -- Build context
    context: dict = {
        "name": name,
        "email": email,
        "phone": phone,
        "links": links,
        "subtitle": subtitle,
        "summary": " ".join(summary_paragraphs),
        "summary_title": summary_section_title,
        "section_order": section_order,
        "sections": sections,
        "skills": skills_grouped,
    }

    # 9 -- Apply variant overrides if requested
    if variant_id is not None:
        variant = (
            db.query(Variant)
            .filter(
                Variant.id == variant_id,
                Variant.targeted_resume_id == resume_id,
            )
            .first()
        )
        if variant is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Variant {variant_id} not found for resume {resume_id}.",
            )
        if variant.overrides:
            context = _apply_variant_overrides(context, variant.overrides)

    # 10 -- Render HTML via Jinja2
    try:
        env = jinja2.Environment(
            autoescape=False,
            undefined=jinja2.StrictUndefined,
        )
        jinja_template = env.from_string(template.html_content)
        rendered_html = jinja_template.render(**context)
    except jinja2.TemplateError as exc:
        logger.error("Jinja2 rendering failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Template rendering error: {exc}",
        ) from exc

    if html_only:
        # Inject the template CSS plus a base preview style that adds outer
        # padding — the @page margins only apply to PDF, so the HTML preview
        # needs explicit body padding for any template.
        preview_base = "body { padding: 16px 20px; }"
        style_tag = f"<style>\n{preview_base}\n{template.css_content}\n</style>"
        if "</head>" in rendered_html:
            rendered_html = rendered_html.replace("</head>", f"{style_tag}\n</head>")
        else:
            rendered_html = f"{style_tag}\n{rendered_html}"
        return rendered_html.encode("utf-8")

    # 11 -- Convert to PDF via WeasyPrint
    try:
        from weasyprint import CSS, HTML as WeasyprintHTML
    except (ImportError, OSError) as exc:
        logger.error("WeasyPrint unavailable: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="PDF generation unavailable: WeasyPrint system dependencies (pango, etc.) are not installed. Use the HTML preview instead.",
        ) from exc

    try:
        css_stylesheet = CSS(string=template.css_content)
        pdf_bytes: bytes = WeasyprintHTML(string=rendered_html).write_pdf(
            stylesheets=[css_stylesheet],
        )
    except Exception as exc:
        logger.error("WeasyPrint PDF generation failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"PDF generation error: {exc}",
        ) from exc

    return pdf_bytes


# ---------------------------------------------------------------------------
# Helper functions
# ---------------------------------------------------------------------------


def _compose_subtitle(header_info: dict) -> str:
    """Build the subtitle line from header_info fields.

    Joins non-empty segments with " | ":
      - citizenship_status + location
      - Languages grouped by fluency level
      - custom_header_text
    """
    parts: list[str] = []

    # Citizenship + location
    cs = header_info.get("citizenship_status")
    city = header_info.get("location_city")
    state = header_info.get("location_state")
    if cs or city or state:
        location_str = ", ".join(filter(None, [city, state]))
        if cs and location_str:
            parts.append(f"{cs} in {location_str}")
        elif cs:
            parts.append(cs)
        elif location_str:
            parts.append(location_str)

    # Languages grouped by fluency level
    languages: list[dict] | None = header_info.get("languages")
    if languages:
        fluency_groups: OrderedDict[str, list[str]] = OrderedDict()
        for lang in languages:
            lang_name = lang.get("language", "")
            fluency = lang.get("fluency", "Fluent")
            if lang_name:
                fluency_groups.setdefault(fluency, []).append(lang_name)
        lang_parts: list[str] = []
        for fluency, names in fluency_groups.items():
            lang_parts.append(f"{fluency} in {', '.join(names)}")
        if lang_parts:
            parts.append(", ".join(lang_parts))

    # Custom text
    custom = header_info.get("custom_header_text")
    if custom:
        parts.append(custom)

    # Also check for a pre-built subtitle in header_info
    if not parts:
        return header_info.get("subtitle") or ""

    return " | ".join(parts)


def _apply_variant_overrides(resume_data: dict, overrides: dict) -> dict:
    """Apply variant overrides to the resume context.

    Supported override keys:
      - summary: replaces the summary text
      - section_order: replaces the section ordering
      - sections: dict of section_type -> list of experience overrides
        Each experience override can replace bullets, title, company, etc.
      - skills: replaces the entire skills list
    """
    result = copy.deepcopy(resume_data)

    if "summary" in overrides:
        result["summary"] = overrides["summary"]

    if "section_order" in overrides:
        result["section_order"] = overrides["section_order"]

    if "sections" in overrides:
        override_sections: dict = overrides["sections"]
        for section_key, override_exps in override_sections.items():
            if section_key not in result["sections"]:
                # Variant adds a new section
                result["sections"][section_key] = override_exps
                continue
            existing = result["sections"][section_key]
            # Apply per-experience overrides by index
            if isinstance(override_exps, list):
                for i, exp_override in enumerate(override_exps):
                    if i < len(existing) and isinstance(exp_override, dict):
                        existing[i].update(exp_override)

    if "skills" in overrides:
        result["skills"] = overrides["skills"]

    return result


def _format_date_range(
    start_date: str | None,
    end_date: str | None,
    status_text: str | None,
) -> str:
    """Format a human-readable date range string.

    Rules:
      - Both dates present: "April 2022 to August 2025"
      - Start only: "April 2022 to Present"
      - No dates: status text (e.g. "Graduated") or empty string
    """
    start_fmt = _format_date(start_date)
    end_fmt = _format_date(end_date)

    if start_fmt and end_fmt:
        return f"{start_fmt} to {end_fmt}"
    if start_fmt:
        return f"{start_fmt} to Present"
    if status_text:
        return status_text
    return ""


def _format_date(raw: str | None) -> str:
    """Parse a date string and return 'Month YYYY' format.

    Accepts ISO-style dates (YYYY-MM-DD, YYYY-MM, YYYY) and passes through
    already-formatted strings gracefully.
    """
    if not raw:
        return ""

    # Try common ISO formats
    for fmt in ("%Y-%m-%d", "%Y-%m"):
        try:
            dt = datetime.strptime(raw, fmt)
            return dt.strftime("%B %Y")
        except ValueError:
            continue

    # Try year-only
    if raw.isdigit() and len(raw) == 4:
        return raw

    # Already human-formatted or unrecognized -- pass through
    return raw
