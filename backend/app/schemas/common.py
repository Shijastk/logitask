from __future__ import annotations

from typing import Any, Generic, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class ProblemDetail(BaseModel):
    """RFC 9457 problem-details body returned by the centralized exception
    handlers. Documents the error shape in OpenAPI so clients can rely on it."""

    type: str = "about:blank"
    title: str
    status: int
    detail: str
    instance: str | None = None
    # Present only on validation failures: the per-field errors from pydantic.
    errors: list[dict[str, Any]] | None = None


class PageMetadata(BaseModel):
    page: int
    page_size: int
    total: int
    pages: int


class Page(BaseModel, Generic[T]):
    """Envelope returned by every list endpoint: the page of results plus the
    metadata a client needs to render pagination controls."""

    items: list[T]
    pagination: PageMetadata

    @classmethod
    def create(cls, items: list[T], total: int, page: int, page_size: int) -> "Page[T]":
        pages = (total + page_size - 1) // page_size if page_size else 0
        return cls(
            items=items,
            pagination=PageMetadata(
                page=page,
                page_size=page_size,
                total=total,
                pages=pages,
            ),
        )
