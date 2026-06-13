from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.enums import FulfillmentStatus, OrderStatus, PaymentStatus


class OrderItemCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: int
    quantity: int = Field(gt=0)


class OrderCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    customer_name: str = Field(min_length=1, max_length=200)
    customer_email: EmailStr
    shipping_address: str | None = Field(default=None, max_length=2000)
    items: list[OrderItemCreate] = Field(min_length=1)

    # Pricing inputs the caller may supply; the service computes the subtotal
    # from the snapshotted line items and derives the total.
    tax: Decimal = Field(default=Decimal("0.00"), ge=0, max_digits=12, decimal_places=2)
    shipping: Decimal = Field(default=Decimal("0.00"), ge=0, max_digits=12, decimal_places=2)
    currency: str = Field(default="USD", min_length=3, max_length=3)

    notes: str | None = Field(default=None, max_length=2000)


class OrderStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: OrderStatus
    note: str | None = Field(default=None, max_length=2000)


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int | None
    product_name: str
    sku: str
    unit_price: Decimal
    quantity: int
    line_total: Decimal


class OrderStatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    from_status: OrderStatus | None
    to_status: OrderStatus
    note: str | None
    created_at: datetime


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_number: str

    customer_name: str
    customer_email: str
    shipping_address: str | None

    status: OrderStatus
    payment_status: PaymentStatus
    fulfillment_status: FulfillmentStatus

    subtotal: Decimal
    tax: Decimal
    shipping: Decimal
    total: Decimal
    currency: str

    notes: str | None

    items: list[OrderItemResponse]
    status_history: list[OrderStatusHistoryResponse]

    created_at: datetime
    updated_at: datetime
