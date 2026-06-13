from __future__ import annotations

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.deps import DbSession, Pagination
from app.schemas.common import Page
from app.schemas.enums import FulfillmentStatus, OrderStatus, PaymentStatus
from app.schemas.order import OrderCreate, OrderResponse, OrderStatusUpdate
from app.services import order_service

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(payload: OrderCreate, db: DbSession) -> OrderResponse:
    return order_service.create_order(db, payload)


@router.get("", response_model=Page[OrderResponse])
def list_orders(
    db: DbSession,
    pagination: Pagination,
    search: Annotated[str | None, Query(max_length=200)] = None,
    order_status: Annotated[OrderStatus | None, Query(alias="status")] = None,
    payment_status: PaymentStatus | None = None,
    fulfillment_status: FulfillmentStatus | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    sort: Annotated[str | None, Query(max_length=40)] = None,
) -> Page[OrderResponse]:
    items, total = order_service.list_orders(
        db,
        search=search,
        status=order_status,
        payment_status=payment_status,
        fulfillment_status=fulfillment_status,
        date_from=date_from,
        date_to=date_to,
        sort=sort,
        page=pagination.page,
        page_size=pagination.page_size,
    )
    return Page.create(items, total, pagination.page, pagination.page_size)


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(order_id: int, db: DbSession) -> OrderResponse:
    return order_service.get_order(db, order_id)


@router.patch("/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int, payload: OrderStatusUpdate, db: DbSession
) -> OrderResponse:
    return order_service.update_order_status(db, order_id, payload)
