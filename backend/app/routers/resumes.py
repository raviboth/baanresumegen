"""FastAPI router for TargetedResume and Variant CRUD endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.targeted_resume import (
    TargetedResumeCreate,
    TargetedResumeDetailResponse,
    TargetedResumeResponse,
    TargetedResumeUpdate,
)
from app.schemas.variant import VariantCreate, VariantResponse, VariantUpdate
from app.services.common import get_active_profile_id
from app.services.integrity import check_resume_references
from app.services.targeted_resume import (
    create_resume,
    delete_resume,
    get_resume,
    get_resumes,
    sync_resume_profile,
    update_resume,
)
from app.services.variant import (
    create_variant,
    delete_variant,
    get_variant,
    get_variants,
    update_variant,
)

router = APIRouter(prefix="/api/resumes", tags=["resumes"])

# ---------------------------------------------------------------------------
# Targeted Resume endpoints
# ---------------------------------------------------------------------------


@router.get("", response_model=list[TargetedResumeResponse])
def list_resumes(
    db: Session = Depends(get_db),
) -> list[TargetedResumeResponse]:
    """List all targeted resumes for the active profile."""
    profile_id = get_active_profile_id(db)
    resumes = get_resumes(db, profile_id)
    return [TargetedResumeResponse.model_validate(r) for r in resumes]


@router.get("/{resume_id}", response_model=TargetedResumeDetailResponse)
def read_resume(
    resume_id: int,
    db: Session = Depends(get_db),
) -> TargetedResumeDetailResponse:
    """Get a single targeted resume by id, with integrity warnings."""
    profile_id = get_active_profile_id(db)
    resume = get_resume(db, resume_id, profile_id)
    integrity = check_resume_references(db, resume)
    response = TargetedResumeDetailResponse.model_validate(resume)
    response.warnings = integrity["warnings"]
    return response


@router.post(
    "",
    response_model=TargetedResumeResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_resume_endpoint(
    data: TargetedResumeCreate,
    db: Session = Depends(get_db),
) -> TargetedResumeResponse:
    """Create a new targeted resume for the active profile.

    If header_info is omitted, it will be auto-filled from the active profile.
    """
    profile_id = get_active_profile_id(db)
    resume = create_resume(db, profile_id, data)
    return TargetedResumeResponse.model_validate(resume)


@router.put("/{resume_id}", response_model=TargetedResumeResponse)
def update_resume_endpoint(
    resume_id: int,
    data: TargetedResumeUpdate,
    db: Session = Depends(get_db),
) -> TargetedResumeResponse:
    """Update an existing targeted resume."""
    profile_id = get_active_profile_id(db)
    resume = update_resume(db, resume_id, profile_id, data)
    return TargetedResumeResponse.model_validate(resume)


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume_endpoint(
    resume_id: int,
    db: Session = Depends(get_db),
) -> None:
    """Delete a targeted resume."""
    profile_id = get_active_profile_id(db)
    delete_resume(db, resume_id, profile_id)


@router.post("/{resume_id}/sync-profile", response_model=TargetedResumeResponse)
def sync_profile_endpoint(
    resume_id: int,
    db: Session = Depends(get_db),
) -> TargetedResumeResponse:
    """Overwrite the resume's header_info with the current active profile data."""
    profile_id = get_active_profile_id(db)
    resume = sync_resume_profile(db, resume_id, profile_id)
    return TargetedResumeResponse.model_validate(resume)


# ---------------------------------------------------------------------------
# Variant endpoints (nested under resumes)
# ---------------------------------------------------------------------------


@router.get(
    "/{resume_id}/variants",
    response_model=list[VariantResponse],
)
def list_variants(
    resume_id: int,
    db: Session = Depends(get_db),
) -> list[VariantResponse]:
    """List all variants for a targeted resume."""
    # Ensure the resume exists and belongs to the active profile
    profile_id = get_active_profile_id(db)
    get_resume(db, resume_id, profile_id)
    variants = get_variants(db, resume_id)
    return [VariantResponse.model_validate(v) for v in variants]


@router.get(
    "/{resume_id}/variants/{variant_id}",
    response_model=VariantResponse,
)
def read_variant(
    resume_id: int,
    variant_id: int,
    db: Session = Depends(get_db),
) -> VariantResponse:
    """Get a single variant by id."""
    profile_id = get_active_profile_id(db)
    get_resume(db, resume_id, profile_id)
    variant = get_variant(db, variant_id, resume_id)
    return VariantResponse.model_validate(variant)


@router.post(
    "/{resume_id}/variants",
    response_model=VariantResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_variant_endpoint(
    resume_id: int,
    data: VariantCreate,
    db: Session = Depends(get_db),
) -> VariantResponse:
    """Create a new variant for a targeted resume."""
    profile_id = get_active_profile_id(db)
    get_resume(db, resume_id, profile_id)
    variant = create_variant(db, resume_id, data)
    return VariantResponse.model_validate(variant)


@router.put(
    "/{resume_id}/variants/{variant_id}",
    response_model=VariantResponse,
)
def update_variant_endpoint(
    resume_id: int,
    variant_id: int,
    data: VariantUpdate,
    db: Session = Depends(get_db),
) -> VariantResponse:
    """Update an existing variant."""
    profile_id = get_active_profile_id(db)
    get_resume(db, resume_id, profile_id)
    variant = update_variant(db, variant_id, resume_id, data)
    return VariantResponse.model_validate(variant)


@router.delete(
    "/{resume_id}/variants/{variant_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_variant_endpoint(
    resume_id: int,
    variant_id: int,
    db: Session = Depends(get_db),
) -> None:
    """Delete a variant."""
    profile_id = get_active_profile_id(db)
    get_resume(db, resume_id, profile_id)
    delete_variant(db, variant_id, resume_id)
