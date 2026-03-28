"""FastAPI router for snippet relevance scoring."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.relevance import (
    RelevanceRequest,
    RelevanceResponse,
    RelevantSnippet,
)
from app.services.snippet_relevance import find_relevant_snippets

router = APIRouter(prefix="/api/snippets", tags=["relevance"])


@router.post("/relevant", response_model=RelevanceResponse)
def get_relevant_snippets(
    body: RelevanceRequest,
    db: Session = Depends(get_db),
) -> RelevanceResponse:
    """Find snippets most relevant to a job description."""
    results = find_relevant_snippets(
        db,
        job_description=body.job_description,
        limit=body.limit,
    )
    return RelevanceResponse(
        snippets=[RelevantSnippet(**r) for r in results],
    )
