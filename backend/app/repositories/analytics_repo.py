from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from sqlalchemy import Row, and_, func, select
from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.product import Product
from app.schemas.enums import OrderStatus, ProductStatus

# Cancelled orders never represent realised revenue, so they are excluded from
# every monetary aggregate below. Everything else (including returns, which were
# paid before being sent back) counts toward the headline numbers.
_REVENUE_EXCLUDED = (OrderStatus.CANCELLED,)


def product_counts(db: Session) -> tuple[int, int, int]:
    """Return (total, active, low_stock) product counts in a single round-trip."""
    low_stock = and_(
        Product.status == ProductStatus.ACTIVE,
        Product.stock_quantity <= Product.low_stock_threshold,
    )
    row = db.execute(
        select(
            func.count(Product.id),
            func.count().filter(Product.status == ProductStatus.ACTIVE),
            func.count().filter(low_stock),
        )
    ).one()
    return int(row[0]), int(row[1]), int(row[2])


def order_counts(db: Session) -> tuple[int, int]:
    """Return (total, pending) order counts."""
    row = db.execute(
        select(
            func.count(Order.id),
            func.count().filter(Order.status == OrderStatus.PENDING),
        )
    ).one()
    return int(row[0]), int(row[1])


def revenue_totals(db: Session) -> tuple[Decimal, int]:
    """Return (total_revenue, counted_orders) over revenue-bearing orders."""
    row = db.execute(
        select(
            func.coalesce(func.sum(Order.total), 0),
            func.count(Order.id),
        ).where(Order.status.not_in(_REVENUE_EXCLUDED))
    ).one()
    return Decimal(str(row[0])), int(row[1])


def sales_trend(db: Session, since: datetime) -> list[Row[tuple[str, Decimal, int]]]:
    """Daily revenue and order count from `since` to now, grouped by calendar day.

    SQLite has no native date type, so `func.date` truncates the stored ISO
    timestamp to a `YYYY-MM-DD` string we group on. Days with no orders are
    absent here and filled in by the service so charts get a continuous axis.
    """
    day = func.date(Order.created_at)
    stmt = (
        select(
            day.label("day"),
            func.coalesce(func.sum(Order.total), 0).label("revenue"),
            func.count(Order.id).label("orders"),
        )
        .where(Order.status.not_in(_REVENUE_EXCLUDED))
        .where(Order.created_at >= since)
        .group_by(day)
        .order_by(day.asc())
    )
    return list(db.execute(stmt).all())


def order_distribution(db: Session) -> list[Row[tuple[OrderStatus, int]]]:
    stmt = (
        select(Order.status, func.count(Order.id))
        .group_by(Order.status)
        .order_by(func.count(Order.id).desc())
    )
    return list(db.execute(stmt).all())


def top_products(
    db: Session, limit: int
) -> list[Row[tuple[int | None, str, str, int, Decimal]]]:
    # Aggregated from the order-item snapshots so the ranking stays accurate even
    # for products that were later renamed or removed.
    stmt = (
        select(
            OrderItem.product_id,
            OrderItem.product_name,
            OrderItem.sku,
            func.sum(OrderItem.quantity).label("units_sold"),
            func.coalesce(func.sum(OrderItem.line_total), 0).label("revenue"),
        )
        .join(Order, Order.id == OrderItem.order_id)
        .where(Order.status.not_in(_REVENUE_EXCLUDED))
        .group_by(OrderItem.product_id, OrderItem.product_name, OrderItem.sku)
        .order_by(func.sum(OrderItem.quantity).desc())
        .limit(limit)
    )
    return list(db.execute(stmt).all())
