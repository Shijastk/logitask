import type { OrderListParams } from "./types";

/**
 * Query-key factory for the order slice. The hierarchy (`all` → `lists`/
 * `details` → specific) lets mutations invalidate at exactly the right level —
 * `orderKeys.lists()` refreshes every filtered/paginated list at once, while a
 * status change can also patch a single `orderKeys.detail(id)`.
 */
export const orderKeys = {
  all: ["orders"] as const,
  lists: () => [...orderKeys.all, "list"] as const,
  list: (params: OrderListParams) => [...orderKeys.lists(), params] as const,
  details: () => [...orderKeys.all, "detail"] as const,
  detail: (id: number) => [...orderKeys.details(), id] as const,
};
