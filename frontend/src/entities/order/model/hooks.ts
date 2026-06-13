import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchOrder, fetchOrders } from "../api/orderApi";
import { orderKeys } from "./keys";
import type { OrderListParams } from "./types";

// Orders change more often than products (statuses move through their
// lifecycle), so they're kept fresher.
const ORDER_STALE_TIME = 30_000;

export function useOrders(params: OrderListParams) {
  return useQuery({
    queryKey: orderKeys.list(params),
    queryFn: ({ signal }) => fetchOrders(params, signal),
    staleTime: ORDER_STALE_TIME,
    // Keep the current page visible while the next one loads so pagination and
    // filtering don't flash an empty table.
    placeholderData: keepPreviousData,
  });
}

/**
 * A small, capped order lookup for the global topbar search. Stays idle until
 * the term is long enough to be meaningful, so opening the search box doesn't
 * fire a request for every keystroke or an unfiltered list.
 */
export function useOrderSearch(term: string, limit = 5) {
  const search = term.trim();
  const params: OrderListParams = { page: 1, pageSize: limit, search };
  return useQuery({
    queryKey: orderKeys.list(params),
    queryFn: ({ signal }) => fetchOrders(params, signal),
    enabled: search.length >= 2,
    staleTime: ORDER_STALE_TIME,
    placeholderData: keepPreviousData,
  });
}

export function useOrder(id: number | undefined) {
  return useQuery({
    queryKey: orderKeys.detail(id ?? -1),
    queryFn: ({ signal }) => fetchOrder(id as number, signal),
    enabled: id !== undefined,
    staleTime: ORDER_STALE_TIME,
  });
}
