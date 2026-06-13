from __future__ import annotations

import mimetypes
from pathlib import Path
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, File, Query, UploadFile, status

from app.api.deps import DbSession, Pagination
from app.core.config import settings
from app.core.exceptions import ValidationError
from app.schemas.common import Page
from app.schemas.enums import ProductStatus
from app.schemas.product import (
    ImageOrderUpdate,
    ProductCreate,
    ProductResponse,
    ProductUpdate,
)
from app.services import product_service

router = APIRouter(prefix="/products", tags=["products"])


@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(payload: ProductCreate, db: DbSession) -> ProductResponse:
    return product_service.create_product(db, payload)


@router.get("", response_model=Page[ProductResponse])
def list_products(
    db: DbSession,
    pagination: Pagination,
    search: Annotated[str | None, Query(max_length=200)] = None,
    category_id: int | None = None,
    product_status: Annotated[ProductStatus | None, Query(alias="status")] = None,
    low_stock: bool | None = None,
    sort: Annotated[str | None, Query(max_length=40)] = None,
) -> Page[ProductResponse]:
    items, total = product_service.list_products(
        db,
        search=search,
        category_id=category_id,
        status=product_status,
        low_stock=low_stock,
        sort=sort,
        page=pagination.page,
        page_size=pagination.page_size,
    )
    return Page.create(items, total, pagination.page, pagination.page_size)


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: DbSession) -> ProductResponse:
    return product_service.get_product(db, product_id)


@router.patch("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int, payload: ProductUpdate, db: DbSession
) -> ProductResponse:
    return product_service.update_product(db, product_id, payload)


@router.post("/{product_id}/archive", response_model=ProductResponse)
def archive_product(product_id: int, db: DbSession) -> ProductResponse:
    return product_service.archive_product(db, product_id)


@router.post("/{product_id}/images", response_model=ProductResponse)
async def upload_product_images(
    product_id: int,
    db: DbSession,
    files: Annotated[list[UploadFile], File()],
) -> ProductResponse:
    # Fail fast on a missing product before touching the filesystem, so a bad id
    # never leaves orphaned uploads behind.
    product_service.get_product(db, product_id)

    if not files:
        raise ValidationError("No files were uploaded.")

    # Validate and persist every file up front; we only attach them to the
    # product once all of them are safely on disk, preserving upload order.
    urls = [await _save_upload(file) for file in files]
    return product_service.add_product_images(db, product_id, urls)


@router.delete("/{product_id}/images/{image_id}", response_model=ProductResponse)
def delete_product_image(
    product_id: int, image_id: int, db: DbSession
) -> ProductResponse:
    return product_service.delete_product_image(db, product_id, image_id)


@router.put("/{product_id}/images/order", response_model=ProductResponse)
def reorder_product_images(
    product_id: int, payload: ImageOrderUpdate, db: DbSession
) -> ProductResponse:
    return product_service.reorder_product_images(db, product_id, payload.image_ids)


async def _save_upload(file: UploadFile) -> str:
    """Validate a single upload and write it to the upload dir, returning the
    public url it will be served under."""
    if file.content_type not in settings.allowed_image_types:
        allowed = ", ".join(settings.allowed_image_types)
        raise ValidationError(
            f"Unsupported image type '{file.content_type}'. Allowed: {allowed}."
        )

    contents = await file.read()
    if not contents:
        raise ValidationError("Uploaded file is empty.")
    if len(contents) > settings.max_upload_size_bytes:
        raise ValidationError(
            f"Image exceeds the {settings.max_upload_size_mb} MB upload limit."
        )

    filename = f"{uuid4().hex}{_extension_for(file)}"
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    (upload_dir / filename).write_bytes(contents)

    return f"/static/uploads/{filename}"


def _extension_for(file: UploadFile) -> str:
    # Prefer the original extension; fall back to one derived from the MIME type
    # so files saved from a stream still get a sensible suffix.
    if file.filename and (suffix := Path(file.filename).suffix):
        return suffix.lower()
    return mimetypes.guess_extension(file.content_type or "") or ".bin"
