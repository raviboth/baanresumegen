"""Service layer for AppSettings operations."""

import logging

import openai
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.app_settings import AppSettings
from app.schemas.app_settings import AppSettingsUpdate
from app.services.encryption import decrypt_value, encrypt_value

logger = logging.getLogger(__name__)


def get_settings(db: Session) -> AppSettings:
    """Return the app_settings row (id=1).

    The llm_api_key is decrypted before the object is returned so that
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
    settings.llm_api_key = decrypt_value(settings.llm_api_key)
    return settings


def update_settings(db: Session, data: AppSettingsUpdate) -> AppSettings:
    """Partial-update the app_settings row.

    Only fields explicitly provided in the request body are updated.
    The llm_api_key is encrypted before it is persisted.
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
    if "llm_api_key" in update_data and update_data["llm_api_key"]:
        update_data["llm_api_key"] = encrypt_value(update_data["llm_api_key"])

    for field, value in update_data.items():
        setattr(settings, field, value)

    db.commit()
    db.refresh(settings)

    # Decrypt for the response
    settings.llm_api_key = decrypt_value(settings.llm_api_key)
    return settings


def verify_llm_connection(db: Session) -> dict:
    """Make a minimal API call to verify the configured LLM endpoint works.

    Returns {"valid": True} on success or {"valid": False, "error": "..."} on failure.
    """
    settings = get_settings(db)

    if not settings.llm_base_url:
        return {"valid": False, "error": "No LLM endpoint URL configured"}

    try:
        client = openai.OpenAI(
            base_url=settings.llm_base_url,
            api_key=settings.llm_api_key or "unused",
        )
        client.chat.completions.create(
            model=settings.llm_model,
            max_tokens=1,
            messages=[{"role": "user", "content": "Say ok"}],
        )
        return {"valid": True}
    except openai.AuthenticationError:
        return {"valid": False, "error": "Invalid API key — authentication failed"}
    except openai.PermissionDeniedError:
        return {"valid": False, "error": "API key lacks required permissions"}
    except openai.APIConnectionError:
        return {
            "valid": False,
            "error": f"Could not connect to {settings.llm_base_url}. Is the server running?",
        }
    except openai.APIError as exc:
        logger.warning("LLM connection verification failed: %s", exc)
        return {"valid": False, "error": f"API error: {exc}"}
