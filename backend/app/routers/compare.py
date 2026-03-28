"""FastAPI router for variant comparison endpoint."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.compare import CompareResponse
from app.services.comparison import compare_variant

router = APIRouter(prefix="/api/compare", tags=["compare"])


@router.get("", response_model=CompareResponse)
def compare(
    base_id: int = Query(..., description="ID of the base targeted resume"),
    variant_id: int = Query(..., description="ID of the variant to compare"),
    db: Session = Depends(get_db),
) -> CompareResponse:
    """Compare a variant against its base targeted resume.

    Returns a structured diff including changed bullets, added/removed
    experiences and skills, summary differences, and section order changes.
    """
    return compare_variant(db, base_id, variant_id)
