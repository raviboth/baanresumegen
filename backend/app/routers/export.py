"""FastAPI router for PDF export and versioning."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.exporter import export_all, export_resume

router = APIRouter(prefix="/api/export", tags=["export"])


@router.post("/all")
def export_all_endpoint(db: Session = Depends(get_db)) -> dict:
    """Batch-export all targeted resumes for the active profile."""
    return export_all(db)


@router.post("/{resume_id}")
def export_resume_endpoint(
    resume_id: int,
    db: Session = Depends(get_db),
) -> dict:
    """Export a single targeted resume as PDF."""
    return export_resume(db, resume_id)


@router.post("/{resume_id}/variants/{variant_id}")
def export_variant_endpoint(
    resume_id: int,
    variant_id: int,
    db: Session = Depends(get_db),
) -> dict:
    """Export a specific variant of a targeted resume as PDF."""
    return export_resume(db, resume_id, variant_id)
