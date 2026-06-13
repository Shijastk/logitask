from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy.orm import Session

from app.repositories import analytics_repo
from app.schemas.dashboard import (
    DashboardSummary,
    OrderDistributionSlice,
    SalesTrendPoint,
    TopProduct,
)

_CENTS = Decimal("0.01")


def get_summary(db: Session) -> DashboardSummary:
    total_products, active_products, low_stock = analytics_repo.product_counts(db)
    total_orders, pending_orders = analytics_repo.order_counts(db)
    revenue, counted_orders = analytics_repo.revenue_totals(db)

    aov = (revenue / counted_orders).quantize(_CENTS, ROUND_HALF_UP) if counted_orders else Decimal("0.00")

    return DashboardSummary(
        total_products=total_products,
        active_products=active_products,
        low_stock_products=low_stock,
        total_orders=total_orders,
        pending_orders=pending_orders,
        total_revenue=revenue.quantize(_CENTS, ROUND_HALF_UP),
        average_order_value=aov,
    )


def get_sales_trend(db: Session, days: int) -> list[SalesTrendPoint]:
    since = datetime.now(timezone.utc) - timedelta(days=days - 1)
    start_date = since.date()

    # Index the sparse DB rows by day so we can emit a continuous series — charts
    # need a point for every day in the window, including the zero-order days.
    rows = {row.day: row for row in analytics_repo.sales_trend(db, since)}

    points: list[SalesTrendPoint] = []
    for offset in range(days):
        current = start_date + timedelta(days=offset)
        row = rows.get(current.isoformat())
        points.append(
            SalesTrendPoint(
                date=current,
                revenue=Decimal(str(row.revenue)) if row else Decimal("0.00"),
                orders=int(row.orders) if row else 0,
            )
        )
    return points


def get_order_distribution(db: Session) -> list[OrderDistributionSlice]:
    return [
        OrderDistributionSlice(status=status, count=count)
        for status, count in analytics_repo.order_distribution(db)
    ]


def get_top_products(db: Session, limit: int) -> list[TopProduct]:
    return [
        TopProduct(
            product_id=product_id,
            name=name,
            sku=sku,
            units_sold=int(units_sold),
            revenue=Decimal(str(revenue)),
        )
        for product_id, name, sku, units_sold, revenue in analytics_repo.top_products(
            db, limit
        )
    ]
