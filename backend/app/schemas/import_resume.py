"""Pydantic schemas for resume import."""

from pydantic import BaseModel


class ImportContact(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    links: list[dict] | None = None


class ImportEntry(BaseModel):
    company: str = ""
    title: str = ""
    start_date: str | None = None
    end_date: str | None = None
    status: str | None = None
    gpa: str | None = None
    bullets: list[str] = []
    section_type: str = "work"


class ImportSkillGroup(BaseModel):
    category: str = ""
    items: list[str] = []


class ParseResponse(BaseModel):
    contact: ImportContact
    summary: str = ""
    entries: list[ImportEntry] = []
    skill_groups: list[ImportSkillGroup] = []
    raw_text: str = ""


class CommitRequest(BaseModel):
    """User-reviewed data to commit as new records."""
    resume_name: str
    template_id: int
    summary: str = ""
    entries: list[ImportEntry] = []
    skill_groups: list[ImportSkillGroup] = []


class CommitResponse(BaseModel):
    resume_id: int
    experiences_created: int
    skills_created: int
