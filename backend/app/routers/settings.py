"""FastAPI router for AppSettings endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.app_settings import AppSettingsResponse, AppSettingsUpdate
from app.services.settings import get_settings, update_settings, verify_llm_connection

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("", response_model=AppSettingsResponse)
def read_settings(
    db: Session = Depends(get_db),
) -> AppSettingsResponse:
    """Get the application settings."""
    settings = get_settings(db)
    return AppSettingsResponse.model_validate(settings)


@router.put("", response_model=AppSettingsResponse)
def update_settings_endpoint(
    data: AppSettingsUpdate,
    db: Session = Depends(get_db),
) -> AppSettingsResponse:
    """Update application settings (partial update)."""
    settings = update_settings(db, data)
    return AppSettingsResponse.model_validate(settings)


@router.post("/verify-llm")
def verify_llm_endpoint(
    db: Session = Depends(get_db),
) -> dict:
    """Verify the configured LLM endpoint by making a minimal API call."""
    return verify_llm_connection(db)
