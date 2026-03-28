"""Router for the AI optimize endpoint."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.optimize import OptimizeRequest, OptimizeResponse
from app.services.ai_optimizer import optimize

router = APIRouter(prefix="/api", tags=["optimize"])


@router.post("/optimize", response_model=OptimizeResponse)
def post_optimize(
    body: OptimizeRequest,
    db: Session = Depends(get_db),
) -> OptimizeResponse:
    """Generate optimization suggestions for resume content.

    Supports two modes:
    - **keyword**: rule-based suggestions using keyword gap analysis
    - **ai**: Claude-powered rewriting via the Anthropic API
    """
    result = optimize(
        db,
        resume_id=body.resume_id,
        variant_id=body.variant_id,
        snippet_id=body.snippet_id,
        job_description=body.job_description,
        mode=body.mode,
    )
    return OptimizeResponse(**result)
