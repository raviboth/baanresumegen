"""Service layer for AppSettings operations."""

import logging

import anthropic
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.app_settings import AppSettings
from app.schemas.app_settings import AppSettingsUpdate
from app.services.encryption import decrypt_value, encrypt_value

logger = logging.getLogger(__name__)


def get_settings(db: Session) -> AppSettings:
    """Return the app_settings row (id=1).

    The claude_api_key is decrypted before the object is returned so that
    callers (API layer, AI service, etc.) receive the usable plaintext.

    Raises 404 if no settings row exists yet.
    """
    settings = db.query(AppSettings).first()
    if settings is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No app settings found. Create a profile first.",
        )
    # Decrypt the API key in-place so downstream code sees plaintext.
    # We use `expire_on_commit=False`-safe attribute assignment; the
    # decrypted value is NOT flushed back because we never commit here.
    settings.claude_api_key = decrypt_value(settings.claude_api_key)
    return settings


def update_settings(db: Session, data: AppSettingsUpdate) -> AppSettings:
    """Partial-update the app_settings row.

    Only fields explicitly provided in the request body are updated.
    The claude_api_key is encrypted before it is persisted.
    Raises 404 if no settings row exists yet.
    """
    settings = db.query(AppSettings).first()
    if settings is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No app settings found. Create a profile first.",
        )

    update_data = data.model_dump(exclude_unset=True)

    # Encrypt the API key before storing
    if "claude_api_key" in update_data and update_data["claude_api_key"]:
        update_data["claude_api_key"] = encrypt_value(update_data["claude_api_key"])

    for field, value in update_data.items():
        setattr(settings, field, value)

    db.commit()
    db.refresh(settings)

    # Decrypt for the response
    settings.claude_api_key = decrypt_value(settings.claude_api_key)
    return settings


def verify_api_key(db: Session) -> dict:
    """Make a minimal Claude API call to verify the stored API key works.

    Returns {"valid": True} on success or {"valid": False, "error": "..."} on failure.
    """
    settings = get_settings(db)
    api_key = settings.claude_api_key

    if not api_key:
        return {"valid": False, "error": "No API key configured"}

    try:
        client = anthropic.Anthropic(api_key=api_key)
        client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=1,
            messages=[{"role": "user", "content": "Say ok"}],
        )
        return {"valid": True}
    except anthropic.AuthenticationError:
        return {"valid": False, "error": "Invalid API key — authentication failed"}
    except anthropic.PermissionDeniedError:
        return {"valid": False, "error": "API key lacks required permissions"}
    except anthropic.APIError as exc:
        logger.warning("API key verification failed: %s", exc)
        return {"valid": False, "error": f"API error: {exc}"}
