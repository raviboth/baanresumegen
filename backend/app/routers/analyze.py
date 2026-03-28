"""FastAPI router for keyword analysis endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.analyze import AnalyzeRequest, AnalyzeResponse
from app.services.keyword_analyzer import analyze_keywords

router = APIRouter(prefix="/api", tags=["analyze"])


@router.post("/analyze", response_model=AnalyzeResponse)
def post_analyze(body: AnalyzeRequest, db: Session = Depends(get_db)) -> dict:
    """Analyze a job description against a targeted resume and return keyword
    match results with suggestions for improvement."""
    return analyze_keywords(
        db=db,
        resume_id=body.resume_id,
        variant_id=body.variant_id,
        job_description=body.job_description,
    )
