from __future__ import annotations

import logging
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import NotFoundError, ConflictError, ValidationError
from app.models.product import Product
from app.models.product_image import ProductImage
from app.repositories import category_repo, product_repo
from app.schemas.enums import ProductStatus
from app.schemas.product import ProductCreate, ProductUpdate

logger = logging.getLogger("app")

# Static mount prefix that image urls are served under; used to map a stored
# url back to its file on disk when an image is removed.
_UPLOAD_URL_PREFIX = "/static/uploads/"


def create_product(db: Session, payload: ProductCreate) -> Product:
    _ensure_sku_available(db, payload.sku)
    if payload.category_id is not None:
        _ensure_category_exists(db, payload.category_id)

    product = Product(**payload.model_dump())
    product_repo.create(db, product)
    db.commit()
    db.refresh(product)
    return product


def get_product(db: Session, product_id: int) -> Product:
    product = product_repo.get(db, product_id)
    if product is None:
        raise NotFoundError(f"Product {product_id} not found.")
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
    return product_repo.list_products(
        db,
        search=search,
        category_id=category_id,
        status=status,
        low_stock=low_stock,
        sort=sort,
        page=page,
        page_size=page_size,
    )


def update_product(db: Session, product_id: int, payload: ProductUpdate) -> Product:
    product = get_product(db, product_id)
    changes = payload.model_dump(exclude_unset=True)

    new_sku = changes.get("sku")
    if new_sku is not None and new_sku != product.sku:
        _ensure_sku_available(db, new_sku)

    new_category = changes.get("category_id")
    if new_category is not None:
        _ensure_category_exists(db, new_category)

    for field, value in changes.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return product


def archive_product(db: Session, product_id: int) -> Product:
    product = get_product(db, product_id)
    product.status = ProductStatus.ARCHIVED
    db.commit()
    db.refresh(product)
    return product


def add_product_images(db: Session, product_id: int, urls: list[str]) -> Product:
    """Append one or more already-saved image urls to the product's gallery,
    keeping their order and refreshing the primary `image_url`."""
    product = get_product(db, product_id)

    next_position = product_repo.max_image_position(db, product_id) + 1
    for offset, url in enumerate(urls):
        product.images.append(
            ProductImage(url=url, position=next_position + offset)
        )

    _sync_primary_image_url(product)
    db.commit()
    db.refresh(product)
    return product


def delete_product_image(db: Session, product_id: int, image_id: int) -> Product:
    product = get_product(db, product_id)

    image = product_repo.get_image(db, product_id, image_id)
    if image is None:
        raise NotFoundError(f"Image {image_id} not found for product {product_id}.")

    _remove_image_file(image.url)
    product.images.remove(image)

    # Close the gap left in the ordering so positions stay contiguous.
    for index, remaining in enumerate(product.images):
        remaining.position = index

    _sync_primary_image_url(product)
    db.commit()
    db.refresh(product)
    return product


def reorder_product_images(
    db: Session, product_id: int, image_ids: list[int]
) -> Product:
    product = get_product(db, product_id)

    current_ids = {image.id for image in product.images}
    requested_ids = set(image_ids)
    if requested_ids != current_ids or len(image_ids) != len(current_ids):
        raise ValidationError(
            "The image order must list each of the product's images exactly once."
        )

    position_by_id = {image_id: index for index, image_id in enumerate(image_ids)}
    for image in product.images:
        image.position = position_by_id[image.id]

    # Re-sort the in-memory collection so the synced primary url and response
    # reflect the new order without another round-trip.
    product.images.sort(key=lambda image: image.position)
    _sync_primary_image_url(product)
    db.commit()
    db.refresh(product)
    return product


def backfill_image_gallery(db: Session) -> int:
    """One-time migration helper: products that predate the gallery have an
    `image_url` but no image rows. Seed a single image row for each so their
    picture shows up in (and can be reordered through) the new UI. Idempotent —
    products that already have image rows are left untouched."""
    from sqlalchemy import select

    stmt = select(Product).where(
        Product.image_url.is_not(None),
        ~Product.images.any(),
    )
    migrated = 0
    for product in db.execute(stmt).scalars().all():
        product.images.append(ProductImage(url=product.image_url, position=0))
        migrated += 1
    if migrated:
        db.commit()
    return migrated


def _sync_primary_image_url(product: Product) -> None:
    # The thumbnail/list views read a single `image_url`; keep it pointed at the
    # first image in the gallery (or clear it when the gallery is empty).
    ordered = sorted(product.images, key=lambda image: image.position)
    product.image_url = ordered[0].url if ordered else None


def _remove_image_file(url: str) -> None:
    if not url.startswith(_UPLOAD_URL_PREFIX):
        return
    filename = url[len(_UPLOAD_URL_PREFIX):]
    target = Path(settings.upload_dir) / filename
    try:
        target.unlink(missing_ok=True)
    except OSError as exc:  # pragma: no cover - best-effort cleanup
        # A leftover file is harmless; never fail the request over it.
        logger.warning("Could not delete image file %s: %s", target, exc)


def _ensure_sku_available(db: Session, sku: str) -> None:
    if product_repo.get_by_sku(db, sku) is not None:
        raise ConflictError(f"A product with SKU '{sku}' already exists.")


def _ensure_category_exists(db: Session, category_id: int) -> None:
    if category_repo.get(db, category_id) is None:
        raise NotFoundError(f"Category {category_id} not found.")
