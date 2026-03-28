from datetime import datetime

from sqlalchemy import ForeignKey, Integer, JSON, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Variant(Base):
    __tablename__ = "variants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    targeted_resume_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("targeted_resumes.id"), nullable=False
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    job_description: Mapped[str] = mapped_column(Text, nullable=False)
    overrides: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    keyword_analysis: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    last_export_hash: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    targeted_resume: Mapped["TargetedResume"] = relationship(  # noqa: F821
        "TargetedResume", back_populates="variants"
    )
