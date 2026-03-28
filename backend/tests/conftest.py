"""Shared test fixtures for BaanResumeGen integration and smoke tests.

Creates an in-memory SQLite database, overrides the FastAPI ``get_db``
dependency, and provides helpers for seeding test data.
"""

import sys
import tempfile
import types
from collections.abc import Generator
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.models import (
    AppSettings,
    Experience,
    Profile,
    Skill,
    Snippet,
    SnippetCategory,
    TargetedResume,
    Template,
    Variant,
)


# ---------------------------------------------------------------------------
# Database engine & session factory (in-memory SQLite)
# ---------------------------------------------------------------------------

TEST_DATABASE_URL = "sqlite://"  # in-memory


@pytest.fixture()
def db_engine():
    """Create a fresh in-memory SQLite engine per test.

    Uses StaticPool so that all connections share the same in-memory
    database (SQLite in-memory DBs are per-connection by default).
    """
    engine = create_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        echo=False,
    )

    # Enable FK enforcement for SQLite
    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    yield engine
    engine.dispose()


@pytest.fixture()
def db_session(db_engine) -> Generator[Session, None, None]:
    """Provide a database session for a single test."""
    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=db_engine
    )
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db_session) -> Generator[TestClient, None, None]:
    """FastAPI TestClient with the DB dependency overridden."""
    from app.main import app

    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db

    with TestClient(app, raise_server_exceptions=False) as c:
        yield c

    app.dependency_overrides.clear()


@pytest.fixture()
def export_tmp_dir():
    """Return a temporary directory for PDF export tests."""
    with tempfile.TemporaryDirectory() as tmpdir:
        yield tmpdir


# ---------------------------------------------------------------------------
# Data seeding helpers
# ---------------------------------------------------------------------------

# NOTE: Use group['items'] instead of group.items because Jinja2 with
# StrictUndefined resolves group.items to the dict.items() method, not
# the dict key 'items'.  This matches the real default_resume.html template.
SIMPLE_HTML_TEMPLATE = """\
<!DOCTYPE html>
<html>
<head><title>Resume</title></head>
<body>
<h1>{{ name }}</h1>
{% if subtitle %}<p>{{ subtitle }}</p>{% endif %}
{% if email %}<p>{{ email }}</p>{% endif %}
{% if summary %}<p>{{ summary }}</p>{% endif %}
{% for section_key in section_order %}
  {% if section_key == "skills" and skills %}
    <h2>Skills</h2>
    {% for group in skills %}
      <h3>{{ group.category }}</h3>
      <p>{{ group['items'] | join(", ") }}</p>
    {% endfor %}
  {% elif section_key in sections %}
    <h2>{{ section_key | title }}</h2>
    {% for exp in sections[section_key] %}
      <h3>{{ exp.title }} at {{ exp.company }}</h3>
      <p>{{ exp.date_range }}</p>
      <ul>
      {% for bullet in exp.bullets %}
        <li>{{ bullet }}</li>
      {% endfor %}
      </ul>
    {% endfor %}
  {% elif section_key == "summary" and summary %}
    <h2>Summary</h2>
    <p>{{ summary }}</p>
  {% endif %}
{% endfor %}
</body>
</html>
"""

SIMPLE_CSS = "body { font-family: sans-serif; }"


@pytest.fixture()
def seed_profile(db_session) -> Profile:
    """Create a minimal profile and app_settings row."""
    profile = Profile(
        first_name="Test",
        last_name="User",
        email="test@example.com",
        phone="555-0100",
    )
    db_session.add(profile)
    db_session.flush()

    settings = AppSettings(
        active_profile_id=profile.id,
        export_root_path="~/Resumes/",
    )
    db_session.add(settings)
    db_session.commit()
    db_session.refresh(profile)
    return profile


@pytest.fixture()
def seed_experience(db_session, seed_profile) -> Experience:
    """Create a single work experience."""
    exp = Experience(
        profile_id=seed_profile.id,
        company="Acme Corp",
        title="Senior Software Engineer",
        start_date="2022-01",
        end_date="2025-06",
        bullets=[
            "Designed microservices architecture using Python and FastAPI",
            "Implemented CI/CD pipelines with Docker and Kubernetes",
            "Led team of 5 engineers to deliver cloud-native platform",
        ],
        tags=["python", "fastapi", "docker", "kubernetes"],
        section_type="work",
    )
    db_session.add(exp)
    db_session.commit()
    db_session.refresh(exp)
    return exp


@pytest.fixture()
def seed_education(db_session, seed_profile) -> Experience:
    """Create an education experience."""
    exp = Experience(
        profile_id=seed_profile.id,
        company="MIT",
        title="B.S. Computer Science",
        start_date="2018-09",
        end_date="2022-05",
        gpa="3.9",
        bullets=["Dean's list every semester"],
        tags=["education"],
        section_type="education",
    )
    db_session.add(exp)
    db_session.commit()
    db_session.refresh(exp)
    return exp


@pytest.fixture()
def seed_skill(db_session, seed_profile) -> Skill:
    """Create a single skill."""
    skill = Skill(
        profile_id=seed_profile.id,
        name="Python",
        category="Languages",
    )
    db_session.add(skill)
    db_session.commit()
    db_session.refresh(skill)
    return skill


@pytest.fixture()
def seed_template(db_session, seed_profile) -> Template:
    """Create a simple HTML/CSS template."""
    tmpl = Template(
        profile_id=seed_profile.id,
        name="Test Template",
        html_content=SIMPLE_HTML_TEMPLATE,
        css_content=SIMPLE_CSS,
        description="A minimal test template",
    )
    db_session.add(tmpl)
    db_session.commit()
    db_session.refresh(tmpl)
    return tmpl


@pytest.fixture()
def seed_resume(
    db_session, seed_profile, seed_experience, seed_skill, seed_template
) -> TargetedResume:
    """Create a targeted resume referencing the seeded data."""
    resume = TargetedResume(
        profile_id=seed_profile.id,
        template_id=seed_template.id,
        name="Test Resume",
        selected_experience_ids=[seed_experience.id],
        selected_skill_ids=[seed_skill.id],
        summary="Experienced software engineer specializing in Python and cloud.",
        section_order=["summary", "work", "education", "skills"],
    )
    db_session.add(resume)
    db_session.commit()
    db_session.refresh(resume)
    return resume


@pytest.fixture()
def seed_category(db_session, seed_profile) -> SnippetCategory:
    """Create a snippet category."""
    cat = SnippetCategory(
        profile_id=seed_profile.id,
        name="Technical Achievements",
        description="Notable technical accomplishments",
    )
    db_session.add(cat)
    db_session.commit()
    db_session.refresh(cat)
    return cat


@pytest.fixture()
def seed_snippet(
    db_session, seed_profile, seed_category, seed_experience, seed_skill
) -> Snippet:
    """Create a snippet linked to experience and skill."""
    snippet = Snippet(
        profile_id=seed_profile.id,
        category_id=seed_category.id,
        title="Microservices Expertise",
        content="Designed and deployed microservices using Python, FastAPI, and Kubernetes",
        tags=["python", "fastapi", "kubernetes", "microservices"],
        linked_experience_ids=[seed_experience.id],
        linked_skill_ids=[seed_skill.id],
    )
    db_session.add(snippet)
    db_session.commit()
    db_session.refresh(snippet)
    return snippet


@pytest.fixture()
def seed_variant(db_session, seed_resume) -> Variant:
    """Create a variant with bullet overrides."""
    variant = Variant(
        targeted_resume_id=seed_resume.id,
        name="Google Variant",
        job_description="Looking for a senior engineer with Python and Kubernetes experience.",
        overrides={
            "summary": "Optimized summary for Google: Cloud-native engineer with Kubernetes expertise.",
            "sections": {
                "work": [
                    {"bullets": [
                        "Architected Google-scale microservices with Python and gRPC",
                        "Managed Kubernetes clusters processing 10M requests/day",
                        "Led cross-functional team delivering ML infrastructure",
                    ]}
                ]
            },
        },
    )
    db_session.add(variant)
    db_session.commit()
    db_session.refresh(variant)
    return variant


# ---------------------------------------------------------------------------
# Convenience fixture: full seed (all entities)
# ---------------------------------------------------------------------------

@pytest.fixture()
def seed_all(
    seed_profile,
    seed_experience,
    seed_education,
    seed_skill,
    seed_template,
    seed_resume,
    seed_category,
    seed_snippet,
    seed_variant,
):
    """Seed all entity types and return them as a dict for easy access."""
    return {
        "profile": seed_profile,
        "experience": seed_experience,
        "education": seed_education,
        "skill": seed_skill,
        "template": seed_template,
        "resume": seed_resume,
        "category": seed_category,
        "snippet": seed_snippet,
        "variant": seed_variant,
    }


# ---------------------------------------------------------------------------
# WeasyPrint mock (system libs may not be available)
# ---------------------------------------------------------------------------

FAKE_PDF_BYTES = b"%PDF-1.4 fake-pdf-content-for-testing"


@pytest.fixture()
def mock_weasyprint():
    """Mock WeasyPrint so tests do not require system libs (pango, etc.).

    The renderer uses a lazy ``from weasyprint import CSS, HTML`` inside
    the function body, so we must inject a fake ``weasyprint`` module
    into ``sys.modules`` so that the import finds our mocks.
    """
    mock_html_cls = MagicMock()
    mock_css_cls = MagicMock()

    mock_html_instance = MagicMock()
    mock_html_instance.write_pdf.return_value = FAKE_PDF_BYTES
    mock_html_cls.return_value = mock_html_instance

    # Create a fake weasyprint module with HTML and CSS classes
    fake_weasyprint = types.ModuleType("weasyprint")
    fake_weasyprint.HTML = mock_html_cls
    fake_weasyprint.CSS = mock_css_cls

    original = sys.modules.get("weasyprint")
    sys.modules["weasyprint"] = fake_weasyprint
    try:
        yield {
            "HTML": mock_html_cls,
            "CSS": mock_css_cls,
            "html_instance": mock_html_instance,
        }
    finally:
        if original is not None:
            sys.modules["weasyprint"] = original
        else:
            sys.modules.pop("weasyprint", None)
