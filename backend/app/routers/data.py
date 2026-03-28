"""FastAPI router for full database export and import."""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.data_transfer import export_all, import_all

router = APIRouter(prefix="/api/data", tags=["data"])


@router.post("/export")
def export_data(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Export the entire database as a JSON payload."""
    return export_all(db)


@router.post("/import")
def import_data(
    payload: dict[str, Any],
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Import a full database dump, replacing all existing data.

    This operation is destructive -- every existing row is deleted before the
    import payload is written.
    """
    try:
        counts = import_all(db, payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Import failed: {exc}",
        ) from exc
    return {"status": "ok", "counts": counts}
