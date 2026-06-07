from datetime import datetime

from sqlalchemy import JSON, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Profile(Base):
    __tablename__ = "profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    first_name: Mapped[str] = mapped_column(String, nullable=False)
    last_name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str | None] = mapped_column(String, nullable=True)
    phone: Mapped[str | None] = mapped_column(String, nullable=True)
    links: Mapped[list | None] = mapped_column(JSON, nullable=True)
    citizenship_status: Mapped[str | None] = mapped_column(String, nullable=True)
    location_city: Mapped[str | None] = mapped_column(String, nullable=True)
    location_state: Mapped[str | None] = mapped_column(String, nullable=True)
    languages: Mapped[list | None] = mapped_column(JSON, nullable=True)
    custom_header_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    experiences: Mapped[list["Experience"]] = relationship(  # noqa: F821
        "Experience", back_populates="profile", lazy="selectin"
    )
    skill_categories: Mapped[list["SkillCategory"]] = relationship(  # noqa: F821
        "SkillCategory", back_populates="profile", lazy="selectin"
    )
    templates: Mapped[list["Template"]] = relationship(  # noqa: F821
        "Template", back_populates="profile", lazy="selectin"
    )
    targeted_resumes: Mapped[list["TargetedResume"]] = relationship(  # noqa: F821
        "TargetedResume", back_populates="profile", lazy="selectin"
    )
    snippet_categories: Mapped[list["SnippetCategory"]] = relationship(  # noqa: F821
        "SnippetCategory", back_populates="profile", lazy="selectin"
    )
    snippets: Mapped[list["Snippet"]] = relationship(  # noqa: F821
        "Snippet", back_populates="profile", lazy="selectin"
    )
    skills: Mapped[list["Skill"]] = relationship(  # noqa: F821
        "Skill", back_populates="profile", lazy="selectin"
    )
