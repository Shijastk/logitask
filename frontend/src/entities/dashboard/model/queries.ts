import { useQuery } from "@tanstack/react-query";
import {
  fetchOrderDistribution,
  fetchSalesTrend,
  fetchSummary,
  fetchTopProducts,
} from "../api/dashboardApi";
import { dashboardKeys } from "./keys";

// Dashboard data tolerates mild staleness; a 60s window avoids hammering the
// API while keeping the numbers fresh enough for an admin view.
const DASHBOARD_STALE_TIME = 60_000;

export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: ({ signal }) => fetchSummary(signal),
    staleTime: DASHBOARD_STALE_TIME,
  });
}

export function useSalesTrend(days = 30) {
  return useQuery({
    queryKey: dashboardKeys.salesTrend(days),
    queryFn: ({ signal }) => fetchSalesTrend(days, signal),
    staleTime: DASHBOARD_STALE_TIME,
  });
}

export function useOrderDistribution() {
  return useQuery({
    queryKey: dashboardKeys.orderDistribution(),
    queryFn: ({ signal }) => fetchOrderDistribution(signal),
    staleTime: DASHBOARD_STALE_TIME,
  });
}

export function useTopProducts(limit = 5) {
  return useQuery({
    queryKey: dashboardKeys.topProducts(limit),
    queryFn: ({ signal }) => fetchTopProducts(limit, signal),
    staleTime: DASHBOARD_STALE_TIME,
  });
}
