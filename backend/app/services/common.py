"""Shared service helpers for BaanResumeGen."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.app_settings import AppSettings


def get_active_profile_id(db: Session) -> int:
    """Read the active_profile_id from app_settings.

    Raises 404 if no app_settings row exists.
    """
    settings = db.query(AppSettings).first()
    if settings is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No app settings found. Please configure an active profile first.",
        )
    return settings.active_profile_id
