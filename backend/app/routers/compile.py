"""FastAPI router for resume compilation (HTML-to-PDF rendering)."""

from pydantic import BaseModel
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.renderer import compile_resume

router = APIRouter(prefix="/api", tags=["compile"])


class CompileRequest(BaseModel):
    """Request body for the compile endpoint."""

    resume_id: int
    variant_id: int | None = None


@router.post("/compile")
def compile_resume_endpoint(
    body: CompileRequest,
    db: Session = Depends(get_db),
) -> Response:
    """Compile a targeted resume into a PDF.

    Accepts a resume_id and an optional variant_id. Returns the raw PDF
    bytes with ``application/pdf`` media type.
    """
    pdf_bytes = compile_resume(db, body.resume_id, body.variant_id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": "inline; filename=\"resume.pdf\"",
        },
    )


@router.post("/compile/html")
def compile_resume_html_endpoint(
    body: CompileRequest,
    db: Session = Depends(get_db),
) -> Response:
    """Compile a targeted resume into HTML (for preview).

    Same as /compile but returns rendered HTML instead of PDF,
    bypassing the WeasyPrint dependency.
    """
    html_bytes = compile_resume(db, body.resume_id, body.variant_id, html_only=True)
    return Response(
        content=html_bytes,
        media_type="text/html",
    )
