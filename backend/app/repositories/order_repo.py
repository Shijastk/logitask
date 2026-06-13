from __future__ import annotations

from datetime import datetime

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import Session, selectinload

from app.models.order import Order
from app.schemas.enums import FulfillmentStatus, OrderStatus, PaymentStatus

_SORT_COLUMNS = {
    "order_number": Order.order_number,
    "customer_name": Order.customer_name,
    "total": Order.total,
    "created_at": Order.created_at,
}
_DEFAULT_SORT = "-created_at"


def get(db: Session, order_id: int) -> Order | None:
    stmt = (
        select(Order)
        .options(
            selectinload(Order.items),
            selectinload(Order.status_history),
        )
        .where(Order.id == order_id)
    )
    return db.execute(stmt).scalar_one_or_none()


def get_by_number(db: Session, order_number: str) -> Order | None:
    return db.execute(
        select(Order).where(Order.order_number == order_number)
    ).scalar_one_or_none()


def list_orders(
    db: Session,
    *,
    search: str | None = None,
    status: OrderStatus | None = None,
    payment_status: PaymentStatus | None = None,
    fulfillment_status: FulfillmentStatus | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    sort: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Order], int]:
    conditions = _build_conditions(
        search=search,
        status=status,
        payment_status=payment_status,
        fulfillment_status=fulfillment_status,
        date_from=date_from,
        date_to=date_to,
    )

    total = db.execute(
        select(func.count()).select_from(Order).where(*conditions)
    ).scalar_one()

    stmt = (
        select(Order)
        .options(selectinload(Order.items))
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
    status: OrderStatus | None,
    payment_status: PaymentStatus | None,
    fulfillment_status: FulfillmentStatus | None,
    date_from: datetime | None,
    date_to: datetime | None,
) -> list[ColumnElement[bool]]:
    conditions: list[ColumnElement[bool]] = []

    if search:
        # Backs the debounced order search across the order number and the
        # customer's name.
        term = f"%{search.strip()}%"
        conditions.append(
            Order.order_number.ilike(term) | Order.customer_name.ilike(term)
        )

    if status is not None:
        conditions.append(Order.status == status)

    if payment_status is not None:
        conditions.append(Order.payment_status == payment_status)

    if fulfillment_status is not None:
        conditions.append(Order.fulfillment_status == fulfillment_status)

    if date_from is not None:
        conditions.append(Order.created_at >= date_from)

    if date_to is not None:
        conditions.append(Order.created_at <= date_to)

    return conditions


def _resolve_order(sort: str | None):
    key = sort or _DEFAULT_SORT
    descending = key.startswith("-")
    column = _SORT_COLUMNS.get(key.lstrip("-"), Order.created_at)
    return column.desc() if descending else column.asc()
