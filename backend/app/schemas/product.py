from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.category import CategoryResponse
from app.schemas.enums import ProductStatus


class ProductImageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    url: str
    position: int


class ImageOrderUpdate(BaseModel):
    """Reorder payload: the full set of image ids in the desired display order."""

    model_config = ConfigDict(extra="forbid")

    image_ids: list[int] = Field(min_length=1)


class ProductCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=200)
    sku: str = Field(min_length=1, max_length=64)
    description: str | None = Field(default=None, max_length=5000)
    category_id: int | None = None

    price: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    cost: Decimal = Field(default=Decimal("0.00"), ge=0, max_digits=12, decimal_places=2)
    currency: str = Field(default="USD", min_length=3, max_length=3)

    stock_quantity: int = Field(default=0, ge=0)
    low_stock_threshold: int = Field(default=5, ge=0)

    status: ProductStatus = ProductStatus.DRAFT
    image_url: str | None = Field(default=None, max_length=500)


class ProductUpdate(BaseModel):
    """Partial update — every field is optional so a PATCH only touches what
    the client actually sends."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=200)
    sku: str | None = Field(default=None, min_length=1, max_length=64)
    description: str | None = Field(default=None, max_length=5000)
    category_id: int | None = None

    price: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    cost: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    currency: str | None = Field(default=None, min_length=3, max_length=3)

    stock_quantity: int | None = Field(default=None, ge=0)
    low_stock_threshold: int | None = Field(default=None, ge=0)

    status: ProductStatus | None = None
    image_url: str | None = Field(default=None, max_length=500)


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    sku: str
    description: str | None
    category_id: int | None
    category: CategoryResponse | None

    price: Decimal
    cost: Decimal
    currency: str

    stock_quantity: int
    low_stock_threshold: int
    is_low_stock: bool

    status: ProductStatus
    image_url: str | None
    images: list[ProductImageResponse] = []

    created_at: datetime
    updated_at: datetime
