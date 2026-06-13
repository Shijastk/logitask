import type { z } from "zod";
import type {
  fulfillmentStatusSchema,
  orderItemSchema,
  orderSchema,
  orderStatusHistorySchema,
  orderStatusSchema,
  orderStatusUpdateSchema,
  paymentStatusSchema,
} from "./schemas";

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;
export type FulfillmentStatus = z.infer<typeof fulfillmentStatusSchema>;

export type OrderItem = z.infer<typeof orderItemSchema>;
export type OrderStatusHistory = z.infer<typeof orderStatusHistorySchema>;
export type Order = z.infer<typeof orderSchema>;
export type OrderStatusUpdate = z.infer<typeof orderStatusUpdateSchema>;

/**
 * Sort keys accepted by `GET /orders`. The values are the raw query strings the
 * backend whitelists (a leading `-` means descending), kept verbatim so they
 * round-trip cleanly through the URL.
 */
export type OrderSort =
  | "-created_at"
  | "created_at"
  | "order_number"
  | "customer_name"
  | "total"
  | "-total";

/**
 * Decoded filter/pagination state for an order list query. `dateFrom`/`dateTo`
 * are plain `YYYY-MM-DD` strings from the date inputs; the api layer widens them
 * to full-day boundaries before they hit the backend.
 */
export interface OrderListParams {
  page: number;
  pageSize: number;
  search?: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  fulfillmentStatus?: FulfillmentStatus;
  dateFrom?: string;
  dateTo?: string;
  sort?: OrderSort;
}
