from __future__ import annotations

from datetime import date
from decimal import Decimal

from pydantic import BaseModel

from app.schemas.enums import OrderStatus


class DashboardSummary(BaseModel):
    total_products: int
    active_products: int
    low_stock_products: int

    total_orders: int
    pending_orders: int

    total_revenue: Decimal
    average_order_value: Decimal


class SalesTrendPoint(BaseModel):
    date: date
    revenue: Decimal
    orders: int


class OrderDistributionSlice(BaseModel):
    status: OrderStatus
    count: int


class TopProduct(BaseModel):
    product_id: int | None
    name: str
    sku: str
    units_sold: int
    revenue: Decimal
