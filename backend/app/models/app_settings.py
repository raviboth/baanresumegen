from datetime import datetime

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class AppSettings(Base):
    __tablename__ = "app_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    active_profile_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("profiles.id"), nullable=False
    )
    export_root_path: Mapped[str] = mapped_column(
        Text, nullable=False, server_default="~/Resumes/"
    )
    auto_export_on_compile: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default="1"
    )
    name_format: Mapped[str] = mapped_column(
        String, nullable=False, server_default="last_first"
    )
    default_template_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("templates.id"), nullable=True
    )
    llm_base_url: Mapped[str] = mapped_column(
        Text, nullable=False, server_default="http://localhost:8080/v1"
    )
    llm_api_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    llm_model: Mapped[str] = mapped_column(
        String, nullable=False, server_default="local-model"
    )
    theme: Mapped[str] = mapped_column(
        String, nullable=False, server_default="system"
    )
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    active_profile: Mapped["Profile"] = relationship(  # noqa: F821
        "Profile", foreign_keys=[active_profile_id]
    )
    default_template: Mapped["Template | None"] = relationship(  # noqa: F821
        "Template", foreign_keys=[default_template_id]
    )
