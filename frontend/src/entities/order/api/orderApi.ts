import { client, type Page } from "@/shared/api";
import { orderSchema } from "../model/schemas";
import type { Order, OrderListParams, OrderStatusUpdate } from "../model/types";

// Transport layer for the order resource. Read callers parse responses through
// the zod schema so contract drift fails loudly here; the status mutation is
// consumed by the feature-layer hook that owns cache concerns.

const pageSchema = (raw: unknown): Page<Order> => {
  const envelope = raw as Page<unknown>;
  return {
    items: envelope.items.map((item) => orderSchema.parse(item)),
    pagination: envelope.pagination,
  };
};

// The backend filters on a `datetime`, while the UI works in whole days. Widen
// the inclusive range to cover the full local day on each end so a single-day
// filter still matches orders placed at any time that day.
function startOfDay(date: string): string {
  return `${date}T00:00:00`;
}

function endOfDay(date: string): string {
  return `${date}T23:59:59`;
}

export async function fetchOrders(
  params: OrderListParams,
  signal?: AbortSignal
): Promise<Page<Order>> {
  const { data } = await client.get("/orders", {
    signal,
    params: {
      page: params.page,
      page_size: params.pageSize,
      search: params.search || undefined,
      status: params.status,
      payment_status: params.paymentStatus,
      fulfillment_status: params.fulfillmentStatus,
      date_from: params.dateFrom ? startOfDay(params.dateFrom) : undefined,
      date_to: params.dateTo ? endOfDay(params.dateTo) : undefined,
      sort: params.sort,
    },
  });
  return pageSchema(data);
}

export async function fetchOrder(
  id: number,
  signal?: AbortSignal
): Promise<Order> {
  const { data } = await client.get(`/orders/${id}`, { signal });
  return orderSchema.parse(data);
}

export async function updateOrderStatus(
  id: number,
  payload: OrderStatusUpdate
): Promise<Order> {
  const { data } = await client.patch(`/orders/${id}/status`, payload);
  return orderSchema.parse(data);
}
