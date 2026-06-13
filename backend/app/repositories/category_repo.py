from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.category import Category


def get(db: Session, category_id: int) -> Category | None:
    return db.get(Category, category_id)


def get_by_slug(db: Session, slug: str) -> Category | None:
    return db.execute(
        select(Category).where(Category.slug == slug)
    ).scalar_one_or_none()


def list_all(db: Session) -> list[Category]:
    # Categories are a small, bounded set, so they are returned unpaginated and
    # alphabetised for predictable rendering in selects and filters.
    return list(
        db.execute(select(Category).order_by(Category.name.asc())).scalars().all()
    )


def create(db: Session, category: Category) -> Category:
    db.add(category)
    db.flush()
    db.refresh(category)
    return category
