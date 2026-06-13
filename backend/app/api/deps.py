from __future__ import annotations

from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db

# Server-side ceiling on page size so a client can't request an unbounded list.
MAX_PAGE_SIZE = 100

DbSession = Annotated[Session, Depends(get_db)]


@dataclass(frozen=True)
class PaginationParams:
    page: int
    page_size: int


def pagination_params(
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = 20,
) -> PaginationParams:
    return PaginationParams(page=page, page_size=page_size)


Pagination = Annotated[PaginationParams, Depends(pagination_params)]
