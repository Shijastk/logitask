from __future__ import annotations

import re
import unicodedata

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError
from app.models.category import Category
from app.repositories import category_repo
from app.schemas.category import CategoryCreate


def list_categories(db: Session) -> list[Category]:
    return category_repo.list_all(db)


def create_category(db: Session, payload: CategoryCreate) -> Category:
    slug = _slugify(payload.slug or payload.name)
    if category_repo.get_by_slug(db, slug) is not None:
        raise ConflictError(f"A category with slug '{slug}' already exists.")

    category = Category(name=payload.name, slug=slug, description=payload.description)
    category_repo.create(db, category)
    db.commit()
    db.refresh(category)
    return category


def _slugify(value: str) -> str:
    # ASCII-fold, lowercase, then collapse any run of non-alphanumerics into a
    # single hyphen — keeps slugs URL-safe and stable across accents/spacing.
    normalised = (
        unicodedata.normalize("NFKD", value)
        .encode("ascii", "ignore")
        .decode("ascii")
    )
    slug = re.sub(r"[^a-z0-9]+", "-", normalised.lower()).strip("-")
    return slug or "category"
