"""Shared schema types for BaanResumeGen."""

from typing import Generic, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    """Paginated list response with total count."""

    items: list[T]
    total: int
    page: int
    page_size: int
    pages: int


class ListResponse(BaseModel, Generic[T]):
    """Simple list response with count."""

    items: list[T]
    count: int


class LinkItem(BaseModel):
    """A link with label and URL."""

    label: str
    url: str


class LanguageItem(BaseModel):
    """A language with fluency level."""

    language: str
    fluency: str | None = None
