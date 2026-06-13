// Query-key factory for the dashboard slice. Centralizing keys keeps cache reads,
// prefetches and invalidations consistent across the app.
export const dashboardKeys = {
  all: ["dashboard"] as const,
  summary: () => [...dashboardKeys.all, "summary"] as const,
  salesTrend: (days: number) =>
    [...dashboardKeys.all, "sales-trend", { days }] as const,
  orderDistribution: () =>
    [...dashboardKeys.all, "order-distribution"] as const,
  topProducts: (limit: number) =>
    [...dashboardKeys.all, "top-products", { limit }] as const,
};
