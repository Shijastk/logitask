import { client } from "@/shared/api";
import {
  dashboardSummarySchema,
  orderDistributionSchema,
  salesTrendSchema,
  topProductsSchema,
  type DashboardSummary,
  type OrderDistributionSlice,
  type SalesTrendPoint,
  type TopProduct,
} from "../model/schemas";

// Each caller parses the response through its zod schema so a backend contract
// drift surfaces here as a clear error instead of an undefined deep in render.

export async function fetchSummary(signal?: AbortSignal): Promise<DashboardSummary> {
  const { data } = await client.get("/dashboard/summary", { signal });
  return dashboardSummarySchema.parse(data);
}

export async function fetchSalesTrend(
  days: number,
  signal?: AbortSignal
): Promise<SalesTrendPoint[]> {
  const { data } = await client.get("/dashboard/sales-trend", {
    params: { days },
    signal,
  });
  return salesTrendSchema.parse(data);
}

export async function fetchOrderDistribution(
  signal?: AbortSignal
): Promise<OrderDistributionSlice[]> {
  const { data } = await client.get("/dashboard/order-distribution", { signal });
  return orderDistributionSchema.parse(data);
}

export async function fetchTopProducts(
  limit: number,
  signal?: AbortSignal
): Promise<TopProduct[]> {
  const { data } = await client.get("/dashboard/top-products", {
    params: { limit },
    signal,
  });
  return topProductsSchema.parse(data);
}
