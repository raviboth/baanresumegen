"""PDF export and versioning service for BaanResumeGen.

Exports compiled PDFs to the filesystem with versioned copies, using
content hashing to skip unchanged resumes.
"""

from __future__ import annotations

import hashlib
import logging
import os
from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.app_settings import AppSettings
from app.models.profile import Profile
from app.models.targeted_resume import TargetedResume
from app.models.variant import Variant
from app.services.common import get_active_profile_id
from app.services.renderer import compile_resume

logger = logging.getLogger(__name__)


def export_resume(
    db: Session,
    resume_id: int,
    variant_id: int | None = None,
) -> dict:
    """Export a targeted resume (or variant) as a PDF to the filesystem.

    1. Compile the PDF via the renderer.
    2. Hash the PDF bytes with SHA-256.
    3. Compare against the stored last_export_hash.
    4. If unchanged, return early.
    5. Otherwise, write the latest PDF and a versioned copy, then update
       the hash on the database record.

    Returns a status dict describing the outcome.
    """
    profile_id = get_active_profile_id(db)

    # 1 -- Compile PDF
    pdf_bytes = compile_resume(db, resume_id, variant_id)

    # 2 -- Compute hash
    pdf_hash = hashlib.sha256(pdf_bytes).hexdigest()

    # 3 -- Load resume record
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

    # Load variant if applicable
    variant: Variant | None = None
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

    # 4 -- Compare hash
    existing_hash = variant.last_export_hash if variant else resume.last_export_hash
    if pdf_hash == existing_hash:
        return {"status": "unchanged", "message": "No changes since last export"}

    # 5 -- Load settings and profile
    settings = db.query(AppSettings).first()
    if settings is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No app settings found.",
        )

    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Profile {profile_id} not found.",
        )

    # 6 -- Determine paths
    export_root = os.path.expanduser(settings.export_root_path)
    folder_name = resume.export_folder_name or resume.name
    folder_path = os.path.join(export_root, folder_name)

    name_format = settings.name_format or "last_first"
    if name_format == "last_first":
        formatted_name = f"{profile.last_name}, {profile.first_name}"
    else:
        formatted_name = f"{profile.first_name} {profile.last_name}"

    if variant:
        latest_filename = f"{formatted_name} - {variant.name}.pdf"
    else:
        latest_filename = f"{formatted_name}.pdf"

    latest_path = os.path.join(folder_path, latest_filename)
    versions_dir = os.path.join(folder_path, "versions")

    # Versioned filename
    timestamp = datetime.now().strftime("%Y-%m-%d_%H%M%S")
    if variant:
        version_filename = f"{timestamp}_{resume.name} - {variant.name}.pdf"
    else:
        version_filename = f"{timestamp}_{resume.name}.pdf"
    versioned_path = os.path.join(versions_dir, version_filename)

    # 7 -- Create directories and write files
    os.makedirs(folder_path, exist_ok=True)
    os.makedirs(versions_dir, exist_ok=True)

    with open(latest_path, "wb") as f:
        f.write(pdf_bytes)

    with open(versioned_path, "wb") as f:
        f.write(pdf_bytes)

    # 8 -- Update hash on the record
    if variant:
        variant.last_export_hash = pdf_hash
    else:
        resume.last_export_hash = pdf_hash
    db.commit()

    logger.info("Exported PDF to %s (version: %s)", latest_path, versioned_path)

    return {
        "status": "exported",
        "path": latest_path,
        "version_path": versioned_path,
    }


def export_all(db: Session) -> dict:
    """Export all targeted resumes for the active profile (base only).

    Returns a summary with counts of exported, unchanged, and errored
    resumes.
    """
    profile_id = get_active_profile_id(db)

    resumes = (
        db.query(TargetedResume)
        .filter(TargetedResume.profile_id == profile_id)
        .all()
    )

    exported = 0
    unchanged = 0
    errors: list[str] = []

    for resume in resumes:
        try:
            result = export_resume(db, resume.id)
            if result["status"] == "exported":
                exported += 1
            elif result["status"] == "unchanged":
                unchanged += 1
        except Exception as exc:
            logger.error("Failed to export resume %d: %s", resume.id, exc)
            errors.append(f"Resume {resume.id} ({resume.name}): {exc}")

    return {"exported": exported, "unchanged": unchanged, "errors": errors}
