"""Service layer for Profile CRUD operations."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.app_settings import AppSettings
from app.models.experience import Experience
from app.models.profile import Profile
from app.models.skill_category import SkillCategory
from app.models.snippet import Snippet
from app.models.snippet_category import SnippetCategory
from app.models.targeted_resume import TargetedResume
from app.models.template import Template
from app.models.variant import Variant
from app.schemas.profile import ProfileCreate, ProfileUpdate


def get_profiles(db: Session) -> list[Profile]:
    """Return all profiles ordered by id."""
    return db.query(Profile).order_by(Profile.id).all()


def get_profile(db: Session, profile_id: int) -> Profile:
    """Return a single profile by id.

    Raises 404 if not found.
    """
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Profile {profile_id} not found.",
        )
    return profile


def create_profile(db: Session, data: ProfileCreate) -> Profile:
    """Create a new profile.

    If this is the first profile, automatically create an app_settings row
    (or update the existing one) to set this profile as active.
    """
    profile = Profile(**data.model_dump())
    db.add(profile)
    db.flush()  # Get the id assigned

    # If this is the first profile, auto-set as active in app_settings
    settings = db.query(AppSettings).first()
    if settings is None:
        settings = AppSettings(active_profile_id=profile.id)
        db.add(settings)

    db.commit()
    db.refresh(profile)
    return profile


def update_profile(db: Session, profile_id: int, data: ProfileUpdate) -> Profile:
    """Update an existing profile. Raises 404 if not found."""
    profile = get_profile(db, profile_id)
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(profile, field, value)
    db.commit()
    db.refresh(profile)
    return profile


def delete_profile(db: Session, profile_id: int) -> None:
    """Delete a profile.

    Raises 400 if it is the last remaining profile.
    If the deleted profile is the active profile, switches active to another.
    """
    profile = get_profile(db, profile_id)

    total_profiles = db.query(Profile).count()
    if total_profiles <= 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete the last profile.",
        )

    # If this profile is the active profile, switch to another
    settings = db.query(AppSettings).first()
    if settings is not None and settings.active_profile_id == profile_id:
        other = (
            db.query(Profile)
            .filter(Profile.id != profile_id)
            .order_by(Profile.id)
            .first()
        )
        if other is not None:
            settings.active_profile_id = other.id

    db.delete(profile)
    db.commit()


def duplicate_profile(db: Session, profile_id: int) -> Profile:
    """Deep-copy a profile and ALL related data.

    Creates copies of: experiences, skills, templates, snippet_categories,
    snippets, targeted_resumes, and variants. Updates all foreign-key
    references and JSON ID arrays using old-to-new ID mappings.

    Runs in a single database transaction.
    """
    original = get_profile(db, profile_id)

    # 1. Copy the profile itself
    new_profile = Profile(
        first_name=original.first_name,
        last_name=original.last_name,
        email=original.email,
        phone=original.phone,
        links=original.links,
        citizenship_status=original.citizenship_status,
        location_city=original.location_city,
        location_state=original.location_state,
        languages=original.languages,
        custom_header_text=original.custom_header_text,
    )
    new_profile.first_name = f"Copy of {original.first_name}"
    db.add(new_profile)
    db.flush()

    new_profile_id = new_profile.id

    # 2. Copy experiences — build old_id -> new_id mapping
    exp_id_map: dict[int, int] = {}
    old_experiences = (
        db.query(Experience)
        .filter(Experience.profile_id == profile_id)
        .all()
    )
    for exp in old_experiences:
        new_exp = Experience(
            profile_id=new_profile_id,
            company=exp.company,
            title=exp.title,
            start_date=exp.start_date,
            end_date=exp.end_date,
            status=exp.status,
            gpa=exp.gpa,
            bullets=exp.bullets,
            tags=exp.tags,
            section_type=exp.section_type,
        )
        db.add(new_exp)
        db.flush()
        exp_id_map[exp.id] = new_exp.id

    # 3. Copy skill categories — build old_id -> new_id mapping
    skill_cat_id_map: dict[int, int] = {}
    old_skill_cats = (
        db.query(SkillCategory)
        .filter(SkillCategory.profile_id == profile_id)
        .all()
    )
    for sc in old_skill_cats:
        new_sc = SkillCategory(
            profile_id=new_profile_id,
            name=sc.name,
            display_title=sc.display_title,
            skill_ids=sc.skill_ids,
        )
        db.add(new_sc)
        db.flush()
        skill_cat_id_map[sc.id] = new_sc.id

    # 4. Copy templates — build old_id -> new_id mapping
    template_id_map: dict[int, int] = {}
    old_templates = (
        db.query(Template).filter(Template.profile_id == profile_id).all()
    )
    for tmpl in old_templates:
        new_tmpl = Template(
            profile_id=new_profile_id,
            name=tmpl.name,
            html_content=tmpl.html_content,
            css_content=tmpl.css_content,
            description=tmpl.description,
        )
        db.add(new_tmpl)
        db.flush()
        template_id_map[tmpl.id] = new_tmpl.id

    # 5. Copy snippet_categories — build old_id -> new_id mapping
    category_id_map: dict[int, int] = {}
    old_categories = (
        db.query(SnippetCategory)
        .filter(SnippetCategory.profile_id == profile_id)
        .all()
    )
    for cat in old_categories:
        new_cat = SnippetCategory(
            profile_id=new_profile_id,
            name=cat.name,
            description=cat.description,
        )
        db.add(new_cat)
        db.flush()
        category_id_map[cat.id] = new_cat.id

    # 6. Copy snippets — remap category_id, linked_experience_ids, linked_skill_ids
    old_snippets = (
        db.query(Snippet).filter(Snippet.profile_id == profile_id).all()
    )
    for snip in old_snippets:
        new_linked_exp_ids = _remap_ids(snip.linked_experience_ids, exp_id_map)
        new_linked_skill_ids = _remap_ids(snip.linked_skill_ids, skill_id_map)

        new_snip = Snippet(
            profile_id=new_profile_id,
            category_id=category_id_map[snip.category_id],
            title=snip.title,
            content=snip.content,
            tags=snip.tags,
            linked_experience_ids=new_linked_exp_ids,
            linked_skill_ids=new_linked_skill_ids,
        )
        db.add(new_snip)

    # 7. Copy targeted_resumes — remap template_id, selected_experience_ids,
    #    selected_skill_ids; also copy child variants
    resume_id_map: dict[int, int] = {}
    old_resumes = (
        db.query(TargetedResume)
        .filter(TargetedResume.profile_id == profile_id)
        .all()
    )
    for res in old_resumes:
        new_selected_exp_ids = _remap_ids(
            res.selected_experience_ids, exp_id_map
        )
        new_selected_skill_ids = _remap_ids(
            res.selected_skill_ids, skill_id_map
        )

        new_res = TargetedResume(
            profile_id=new_profile_id,
            template_id=template_id_map[res.template_id],
            name=res.name,
            header_info=res.header_info,
            selected_experience_ids=new_selected_exp_ids,
            selected_skill_ids=new_selected_skill_ids,
            section_order=res.section_order,
            export_folder_name=res.export_folder_name,
            last_export_hash=None,
        )
        db.add(new_res)
        db.flush()
        resume_id_map[res.id] = new_res.id

    # 8. Copy variants — remap targeted_resume_id
    for old_resume_id, new_resume_id in resume_id_map.items():
        old_variants = (
            db.query(Variant)
            .filter(Variant.targeted_resume_id == old_resume_id)
            .all()
        )
        for var in old_variants:
            new_var = Variant(
                targeted_resume_id=new_resume_id,
                name=var.name,
                job_description=var.job_description,
                overrides=var.overrides,
                keyword_analysis=var.keyword_analysis,
                last_export_hash=None,
            )
            db.add(new_var)

    db.commit()
    db.refresh(new_profile)
    return new_profile


def _remap_ids(
    id_list: list | None,
    id_map: dict[int, int],
) -> list[int] | None:
    """Remap a JSON list of old IDs to new IDs using the provided mapping.

    IDs not found in the mapping are silently dropped.
    Returns None if input is None.
    """
    if id_list is None:
        return None
    return [id_map[old_id] for old_id in id_list if old_id in id_map]
