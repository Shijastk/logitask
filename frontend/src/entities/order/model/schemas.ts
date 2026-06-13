import { z } from "zod";

// Order lifecycle and derived statuses, mirrored from the backend enums in
// `schemas/enums.py`. Declared here so the order slice owns its own contract
// rather than reaching into the dashboard slice (FSD forbids sideways imports).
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

export const paymentStatusSchema = z.enum([
  "pending",
  "paid",
  "refunded",
  "failed",
]);

export const fulfillmentStatusSchema = z.enum([
  "unfulfilled",
  "partial",
  "fulfilled",
  "returned",
]);

// Decimal columns arrive as JSON strings; coerce so the UI does arithmetic and
// formatting on plain numbers.
const money = z.coerce.number();

export const orderItemSchema = z.object({
  id: z.number(),
  // Null when the source product has since been deleted; the snapshot fields
  // below keep the line meaningful regardless.
  product_id: z.number().nullable(),
  product_name: z.string(),
  sku: z.string(),
  unit_price: money,
  quantity: z.number(),
  line_total: money,
});

export const orderStatusHistorySchema = z.object({
  id: z.number(),
  // Null only on the opening entry, where the order had no prior state.
  from_status: orderStatusSchema.nullable(),
  to_status: orderStatusSchema,
  note: z.string().nullable(),
  created_at: z.string(),
});

export const orderSchema = z.object({
  id: z.number(),
  order_number: z.string(),

  customer_name: z.string(),
  customer_email: z.string(),
  shipping_address: z.string().nullable(),

  status: orderStatusSchema,
  payment_status: paymentStatusSchema,
  fulfillment_status: fulfillmentStatusSchema,

  subtotal: money,
  tax: money,
  shipping: money,
  total: money,
  currency: z.string(),

  notes: z.string().nullable(),

  items: z.array(orderItemSchema),
  status_history: z.array(orderStatusHistorySchema),

  created_at: z.string(),
  updated_at: z.string(),
});

/** Inbound payload for `PATCH /orders/{id}/status`. */
export const orderStatusUpdateSchema = z.object({
  status: orderStatusSchema,
  note: z.string().max(2000).nullable().optional(),
});
