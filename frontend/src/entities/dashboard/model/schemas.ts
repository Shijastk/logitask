import { z } from "zod";

// The order lifecycle statuses, mirrored from the backend enum. Kept here
// because the dashboard's distribution chart is the first consumer; the order
// entity re-uses the same source when it lands.
export const orderStatusSchema = z.enum([
  "draft",
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
]);

// The backend serializes Decimal fields as JSON strings; coerce so the rest of
// the app works with plain numbers.
const money = z.coerce.number();

export const dashboardSummarySchema = z.object({
  total_products: z.number(),
  active_products: z.number(),
  low_stock_products: z.number(),
  total_orders: z.number(),
  pending_orders: z.number(),
  total_revenue: money,
  average_order_value: money,
});

export const salesTrendPointSchema = z.object({
  date: z.string(),
  revenue: money,
  orders: z.number(),
});

export const salesTrendSchema = z.array(salesTrendPointSchema);

export const orderDistributionSliceSchema = z.object({
  status: orderStatusSchema,
  count: z.number(),
});

export const orderDistributionSchema = z.array(orderDistributionSliceSchema);

export const topProductSchema = z.object({
  product_id: z.number().nullable(),
  name: z.string(),
  sku: z.string(),
  units_sold: z.number(),
  revenue: money,
});

export const topProductsSchema = z.array(topProductSchema);

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
export type SalesTrendPoint = z.infer<typeof salesTrendPointSchema>;
export type OrderDistributionSlice = z.infer<typeof orderDistributionSliceSchema>;
export type TopProduct = z.infer<typeof topProductSchema>;
