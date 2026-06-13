from __future__ import annotations

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import Session, selectinload

from app.models.product import Product
from app.models.product_image import ProductImage
from app.schemas.enums import ProductStatus

# Whitelisted sort keys → ORM columns. Keeps the public `sort` parameter from
# leaking arbitrary column access while supporting ascending/descending order.
_SORT_COLUMNS = {
    "name": Product.name,
    "price": Product.price,
    "stock_quantity": Product.stock_quantity,
    "created_at": Product.created_at,
}
_DEFAULT_SORT = "-created_at"


def get(db: Session, product_id: int) -> Product | None:
    stmt = (
        select(Product)
        .options(selectinload(Product.category), selectinload(Product.images))
        .where(Product.id == product_id)
    )
    return db.execute(stmt).scalar_one_or_none()


def get_by_sku(db: Session, sku: str) -> Product | None:
    return db.execute(select(Product).where(Product.sku == sku)).scalar_one_or_none()


def create(db: Session, product: Product) -> Product:
    db.add(product)
    db.flush()
    db.refresh(product)
    return product


def list_products(
    db: Session,
    *,
    search: str | None = None,
    category_id: int | None = None,
    status: ProductStatus | None = None,
    low_stock: bool | None = None,
    sort: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Product], int]:
    conditions = _build_conditions(
        search=search,
        category_id=category_id,
        status=status,
        low_stock=low_stock,
    )

    total = db.execute(
        select(func.count()).select_from(Product).where(*conditions)
    ).scalar_one()

    stmt = (
        select(Product)
        .options(selectinload(Product.category), selectinload(Product.images))
        .where(*conditions)
        .order_by(_resolve_order(sort))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = list(db.execute(stmt).scalars().all())
    return items, total


def _build_conditions(
    *,
    search: str | None,
    category_id: int | None,
    status: ProductStatus | None,
    low_stock: bool | None,
) -> list[ColumnElement[bool]]:
    conditions: list[ColumnElement[bool]] = []

    if search:
        # Case-insensitive partial match across name and SKU — this backs the
        # debounced search box on the products table.
        term = f"%{search.strip()}%"
        conditions.append(Product.name.ilike(term) | Product.sku.ilike(term))

    if category_id is not None:
        conditions.append(Product.category_id == category_id)

    if status is not None:
        conditions.append(Product.status == status)

    if low_stock:
        # Low stock is only meaningful for active products that are at or below
        # their threshold — mirrors Product.is_low_stock at the query level.
        conditions.append(Product.status == ProductStatus.ACTIVE)
        conditions.append(Product.stock_quantity <= Product.low_stock_threshold)

    return conditions


def _resolve_order(sort: str | None):
    key = sort or _DEFAULT_SORT
    descending = key.startswith("-")
    column = _SORT_COLUMNS.get(key.lstrip("-"), Product.created_at)
    return column.desc() if descending else column.asc()


def get_image(db: Session, product_id: int, image_id: int) -> ProductImage | None:
    stmt = select(ProductImage).where(
        ProductImage.id == image_id, ProductImage.product_id == product_id
    )
    return db.execute(stmt).scalar_one_or_none()


def max_image_position(db: Session, product_id: int) -> int:
    """Highest position currently in use, or -1 when the gallery is empty (so the
    caller can append at `max + 1` starting from 0)."""
    result = db.execute(
        select(func.max(ProductImage.position)).where(
            ProductImage.product_id == product_id
        )
    ).scalar_one_or_none()
    return -1 if result is None else result
