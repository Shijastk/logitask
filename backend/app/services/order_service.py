from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, InsufficientStockError, NotFoundError
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.order_status_history import OrderStatusHistory
from app.models.product import Product
from app.repositories import order_repo
from app.schemas.enums import (
    ORDER_STATUS_TRANSITIONS,
    FulfillmentStatus,
    OrderStatus,
    PaymentStatus,
)
from app.schemas.order import OrderCreate, OrderStatusUpdate


def create_order(db: Session, payload: OrderCreate) -> Order:
    """Create an order atomically.

    Stock checks, stock decrements, line-item snapshots, total calculation and
    the opening status-history row must all succeed together or not at all, so
    the whole operation runs inside a single transaction. Any failure (most
    commonly insufficient stock) rolls back every change — no order is written
    and no stock is consumed.
    """
    # Collapse duplicate product lines so a product ordered twice is validated
    # against its true cumulative quantity and snapshotted as one item.
    requested: dict[int, int] = {}
    for line in payload.items:
        requested[line.product_id] = requested.get(line.product_id, 0) + line.quantity

    with db.begin():
        products = _load_products(db, list(requested))

        order = Order(
            order_number=_generate_order_number(),
            customer_name=payload.customer_name,
            customer_email=str(payload.customer_email),
            shipping_address=payload.shipping_address,
            status=OrderStatus.PENDING,
            tax=payload.tax,
            shipping=payload.shipping,
            currency=payload.currency,
            notes=payload.notes,
        )

        subtotal = Decimal("0.00")
        for product_id, quantity in requested.items():
            product = products[product_id]

            if product.stock_quantity < quantity:
                raise InsufficientStockError(
                    f"Insufficient stock for '{product.name}' (SKU {product.sku}): "
                    f"requested {quantity}, available {product.stock_quantity}."
                )

            product.stock_quantity -= quantity
            line_total = (product.price * quantity).quantize(Decimal("0.01"))
            subtotal += line_total

            order.items.append(
                OrderItem(
                    product_id=product.id,
                    product_name=product.name,
                    sku=product.sku,
                    unit_price=product.price,
                    quantity=quantity,
                    line_total=line_total,
                )
            )

        order.subtotal = subtotal
        order.total = subtotal + payload.tax + payload.shipping

        # Opening history entry — `from_status` is null because the order has no
        # prior state.
        order.status_history.append(
            OrderStatusHistory(
                from_status=None,
                to_status=order.status,
                note="Order created",
            )
        )

        db.add(order)

    return order


def _load_products(db: Session, product_ids: list[int]) -> dict[int, Product]:
    rows = db.execute(
        select(Product).where(Product.id.in_(product_ids))
    ).scalars().all()
    products = {product.id: product for product in rows}

    missing = [pid for pid in product_ids if pid not in products]
    if missing:
        joined = ", ".join(str(pid) for pid in missing)
        raise NotFoundError(f"Product(s) not found: {joined}.")

    return products


def _generate_order_number() -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    return f"ORD-{stamp}-{uuid4().hex[:8].upper()}"


def get_order(db: Session, order_id: int) -> Order:
    order = order_repo.get(db, order_id)
    if order is None:
        raise NotFoundError(f"Order {order_id} not found.")
    return order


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
    return order_repo.list_orders(
        db,
        search=search,
        status=status,
        payment_status=payment_status,
        fulfillment_status=fulfillment_status,
        date_from=date_from,
        date_to=date_to,
        sort=sort,
        page=page,
        page_size=page_size,
    )


# Side effects on payment/fulfillment when an order reaches a given status. Keeps
# the derived statuses consistent with the lifecycle without a separate workflow.
_STATUS_SIDE_EFFECTS: dict[OrderStatus, dict[str, object]] = {
    OrderStatus.CONFIRMED: {"payment_status": PaymentStatus.PAID},
    OrderStatus.DELIVERED: {"fulfillment_status": FulfillmentStatus.FULFILLED},
    OrderStatus.CANCELLED: {"fulfillment_status": FulfillmentStatus.UNFULFILLED},
    OrderStatus.RETURNED: {
        "payment_status": PaymentStatus.REFUNDED,
        "fulfillment_status": FulfillmentStatus.RETURNED,
    },
}


def update_order_status(
    db: Session, order_id: int, payload: OrderStatusUpdate
) -> Order:
    """Move an order to a new status, enforcing the lifecycle transition rules.

    Only transitions declared in `ORDER_STATUS_TRANSITIONS` are accepted; anything
    else is a 409. The change and its derived payment/fulfillment side effects are
    written together with a history row so the order timeline stays complete.
    """
    order = get_order(db, order_id)
    current = order.status
    target = payload.status

    if target == current:
        raise ConflictError(f"Order is already '{current.value}'.")

    if target not in ORDER_STATUS_TRANSITIONS.get(current, set()):
        raise ConflictError(
            f"Cannot move order from '{current.value}' to '{target.value}'."
        )

    order.status = target
    for field, value in _STATUS_SIDE_EFFECTS.get(target, {}).items():
        setattr(order, field, value)

    order.status_history.append(
        OrderStatusHistory(from_status=current, to_status=target, note=payload.note)
    )

    db.commit()
    db.refresh(order)
    return order
