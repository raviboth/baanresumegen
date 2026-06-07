"""Pydantic schemas for the AppSettings model."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, computed_field


class AppSettingsUpdate(BaseModel):
    """All fields optional for updating settings (single-row table)."""

    active_profile_id: int | None = None
    export_root_path: str | None = None
    auto_export_on_compile: bool | None = None
    name_format: str | None = None
    default_template_id: int | None = None
    llm_base_url: str | None = None
    llm_api_key: str | None = None
    llm_model: str | None = None
    theme: str | None = None


class AppSettingsResponse(BaseModel):
    """AppSettings response including all fields."""

    id: int
    active_profile_id: int
    export_root_path: str = "~/Resumes/"
    auto_export_on_compile: bool = True
    name_format: str = "last_first"
    default_template_id: int | None = None
    llm_base_url: str = "http://localhost:8080/v1"
    llm_api_key: str | None = None
    llm_model: str = "local-model"
    theme: str = "system"
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def llm_api_key_set(self) -> bool:
        """True when an API key has been configured."""
        return bool(self.llm_api_key)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def llm_api_key_masked(self) -> str | None:
        """Masked representation of the key, e.g. 'sk-...xxxx'."""
        if not self.llm_api_key:
            return None
        key = self.llm_api_key
        if len(key) <= 6:
            return "***-****"
        return f"{key[:3]}...{key[-4:]}"
