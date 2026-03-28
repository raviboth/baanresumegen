"""Seed default HTML/CSS resume templates into the database."""

import logging
from pathlib import Path

from sqlalchemy.orm import Session

from app.models.template import Template

logger = logging.getLogger(__name__)

TEMPLATE_DIR = Path(__file__).resolve().parent.parent / "templates"
DEFAULT_PROFILE_ID = 1

# All templates share the same HTML structure but use different CSS.
TEMPLATES = [
    {
        "name": "Classic Professional",
        "css_file": "default_resume.css",
        "description": "Clean, single-column ATS-friendly resume layout.",
    },
    {
        "name": "Modern Minimal",
        "css_file": "modern_minimal.css",
        "description": "Light Helvetica design with thin rules and en-dash bullets.",
    },
    {
        "name": "Executive Serif",
        "css_file": "executive_serif.css",
        "description": "Georgia serif font with navy accents for a polished, senior look.",
    },
    {
        "name": "Compact Dense",
        "css_file": "compact_dense.css",
        "description": "Narrow font and tight spacing to fit more content on one page.",
    },
]

HTML_FILE = "default_resume.html"


def seed_default_template(db: Session) -> None:
    """Insert all default resume templates if they do not already exist.

    This function is idempotent: it checks for existing templates by name
    and profile_id before inserting.
    """
    html_path = TEMPLATE_DIR / HTML_FILE
    if not html_path.exists():
        logger.warning("Template HTML not found at %s — skipping seed.", html_path)
        return

    html_content = html_path.read_text(encoding="utf-8")

    for tmpl in TEMPLATES:
        existing = (
            db.query(Template)
            .filter(
                Template.profile_id == DEFAULT_PROFILE_ID,
                Template.name == tmpl["name"],
            )
            .first()
        )
        if existing is not None:
            logger.info(
                "Template '%s' already exists (id=%d), skipping.",
                tmpl["name"],
                existing.id,
            )
            continue

        css_path = TEMPLATE_DIR / tmpl["css_file"]
        if not css_path.exists():
            logger.warning(
                "CSS file %s not found — skipping template '%s'.",
                css_path,
                tmpl["name"],
            )
            continue

        css_content = css_path.read_text(encoding="utf-8")

        template = Template(
            profile_id=DEFAULT_PROFILE_ID,
            name=tmpl["name"],
            html_content=html_content,
            css_content=css_content,
            description=tmpl["description"],
        )
        db.add(template)
        db.commit()
        db.refresh(template)
        logger.info("Seeded template '%s' (id=%d).", tmpl["name"], template.id)
