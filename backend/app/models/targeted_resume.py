from datetime import datetime

from sqlalchemy import ForeignKey, Integer, JSON, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class TargetedResume(Base):
    __tablename__ = "targeted_resumes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    profile_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("profiles.id"), nullable=False
    )
    template_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("templates.id"), nullable=False
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    header_info: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    selected_experience_ids: Mapped[list | None] = mapped_column(JSON, nullable=True)
    selected_skill_ids: Mapped[list | None] = mapped_column(JSON, nullable=True)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    section_order: Mapped[list | None] = mapped_column(JSON, nullable=True)
    export_folder_name: Mapped[str | None] = mapped_column(String, nullable=True)
    last_export_hash: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    profile: Mapped["Profile"] = relationship(  # noqa: F821
        "Profile", back_populates="targeted_resumes"
    )
    template: Mapped["Template"] = relationship(  # noqa: F821
        "Template", back_populates="targeted_resumes"
    )
    variants: Mapped[list["Variant"]] = relationship(  # noqa: F821
        "Variant", back_populates="targeted_resume", lazy="selectin"
    )
