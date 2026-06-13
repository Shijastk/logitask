from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Query

from app.api.deps import DbSession
from app.schemas.dashboard import (
    DashboardSummary,
    OrderDistributionSlice,
    SalesTrendPoint,
    TopProduct,
)
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def get_summary(db: DbSession) -> DashboardSummary:
    return dashboard_service.get_summary(db)


@router.get("/sales-trend", response_model=list[SalesTrendPoint])
def get_sales_trend(
    db: DbSession,
    days: Annotated[int, Query(ge=1, le=365)] = 30,
) -> list[SalesTrendPoint]:
    return dashboard_service.get_sales_trend(db, days)


@router.get("/order-distribution", response_model=list[OrderDistributionSlice])
def get_order_distribution(db: DbSession) -> list[OrderDistributionSlice]:
    return dashboard_service.get_order_distribution(db)


@router.get("/top-products", response_model=list[TopProduct])
def get_top_products(
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=50)] = 5,
) -> list[TopProduct]:
    return dashboard_service.get_top_products(db, limit)
