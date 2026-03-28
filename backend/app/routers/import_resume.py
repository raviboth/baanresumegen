"""Router for resume import (parse PDF and commit structured data)."""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.experience import Experience
from app.models.skill_category import SkillCategory
from app.models.skill_pool import SkillPool
from app.models.targeted_resume import TargetedResume
from app.models.template import Template
from app.schemas.import_resume import CommitRequest, CommitResponse, ParseResponse
from app.services.common import get_active_profile_id
from app.services.resume_parser import parse_pdf, parsed_resume_to_dict
from app.services.targeted_resume import _build_header_info
from app.models.profile import Profile

router = APIRouter(prefix="/api/import", tags=["import"])

MAX_UPLOAD_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/parse", response_model=ParseResponse)
async def parse_resume(
    file: UploadFile,
) -> ParseResponse:
    """Upload a PDF and parse it into structured resume data."""
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No file provided.",
        )

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ("pdf",):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type: .{ext}. Only PDF files are supported.",
        )

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if len(file_bytes) > MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum upload size is {MAX_UPLOAD_SIZE // (1024 * 1024)} MB.",
        )

    try:
        parsed = parse_pdf(file_bytes)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        )

    return ParseResponse(**parsed_resume_to_dict(parsed))


@router.post("/commit", response_model=CommitResponse)
def commit_import(
    data: CommitRequest,
    db: Session = Depends(get_db),
) -> CommitResponse:
    """Commit reviewed import data: create experiences, skills, and a resume."""
    profile_id = get_active_profile_id(db)

    # Validate template exists
    template = db.query(Template).filter(Template.id == data.template_id).first()
    if template is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Template {data.template_id} not found.",
        )

    experience_ids: list[int] = []
    experiences_created = 0

    # Create summary experience if provided
    if data.summary.strip():
        summary_exp = Experience(
            profile_id=profile_id,
            company="",
            title="Imported Summary",
            section_type="summary",
            bullets=[data.summary.strip()],
            tags=["imported"],
        )
        db.add(summary_exp)
        db.flush()
        experience_ids.append(summary_exp.id)
        experiences_created += 1

    # Create experience entries
    for entry in data.entries:
        exp = Experience(
            profile_id=profile_id,
            company=entry.company,
            title=entry.title,
            start_date=entry.start_date,
            end_date=entry.end_date,
            status=entry.status,
            gpa=entry.gpa,
            bullets=entry.bullets,
            section_type=entry.section_type,
            tags=["imported"],
        )
        db.add(exp)
        db.flush()
        experience_ids.append(exp.id)
        experiences_created += 1

    # Create skills
    skills_created = 0
    skill_category_ids: list[int] = []

    for group in data.skill_groups:
        pool_ids: list[int] = []
        for skill_name in group.items:
            # Check if skill already exists in pool
            existing = (
                db.query(SkillPool)
                .filter(SkillPool.name == skill_name)
                .first()
            )
            if existing:
                pool_ids.append(existing.id)
            else:
                new_skill = SkillPool(name=skill_name)
                db.add(new_skill)
                db.flush()
                pool_ids.append(new_skill.id)
                skills_created += 1

        if pool_ids:
            cat = SkillCategory(
                profile_id=profile_id,
                name=group.category,
                display_title=group.category,
                skill_ids=pool_ids,
            )
            db.add(cat)
            db.flush()
            skill_category_ids.append(cat.id)

    # Build header_info from profile
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    header_info = _build_header_info(profile) if profile else {}

    # Determine section order from imported entries
    section_types_seen: list[str] = []
    if data.summary.strip():
        section_types_seen.append("summary")
    for entry in data.entries:
        if entry.section_type not in section_types_seen:
            section_types_seen.append(entry.section_type)
    if skill_category_ids:
        section_types_seen.append("skills")

    # Create the targeted resume
    resume = TargetedResume(
        profile_id=profile_id,
        template_id=data.template_id,
        name=data.resume_name,
        header_info=header_info,
        selected_experience_ids=experience_ids,
        selected_skill_ids=skill_category_ids,
        section_order=section_types_seen,
        export_folder_name=data.resume_name,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    return CommitResponse(
        resume_id=resume.id,
        experiences_created=experiences_created,
        skills_created=skills_created,
    )
