import type { ProductListParams } from "./types";

/**
 * Query-key factory for the product slice. The hierarchy (`all` → `lists`/
 * `details` → specific) lets mutations invalidate at exactly the right level —
 * e.g. `productKeys.lists()` refreshes every filtered/paginated list at once.
 */
export const productKeys = {
  all: ["products"] as const,
  lists: () => [...productKeys.all, "list"] as const,
  list: (params: ProductListParams) => [...productKeys.lists(), params] as const,
  details: () => [...productKeys.all, "detail"] as const,
  detail: (id: number) => [...productKeys.details(), id] as const,
};
