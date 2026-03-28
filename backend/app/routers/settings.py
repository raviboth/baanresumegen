"""FastAPI router for AppSettings endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.app_settings import AppSettingsResponse, AppSettingsUpdate
from app.services.settings import get_settings, update_settings, verify_api_key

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
    """Update application settings (partial update).

    Can be used to switch the active profile, change export paths,
    toggle auto-export, update the API key, etc.
    """
    settings = update_settings(db, data)
    return AppSettingsResponse.model_validate(settings)


@router.post("/verify-api-key")
def verify_api_key_endpoint(
    db: Session = Depends(get_db),
) -> dict:
    """Verify the stored Claude API key by making a minimal API call."""
    return verify_api_key(db)
