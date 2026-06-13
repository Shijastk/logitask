import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchProduct, fetchProducts } from "../api/productApi";
import { productKeys } from "./keys";
import type { ProductListParams } from "./types";

// Products tolerate a few minutes of staleness on a list view.
const PRODUCT_STALE_TIME = 5 * 60_000;

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: ({ signal }) => fetchProducts(params, signal),
    staleTime: PRODUCT_STALE_TIME,
    // Keep the current page visible while the next one loads so pagination and
    // filtering don't flash an empty table.
    placeholderData: keepPreviousData,
  });
}

/**
 * A small, capped product lookup for the global topbar search. Stays idle until
 * the term is long enough to be meaningful, so opening the search box doesn't
 * fire a request for every keystroke or an unfiltered list.
 */
export function useProductSearch(term: string, limit = 5) {
  const search = term.trim();
  const params: ProductListParams = { page: 1, pageSize: limit, search };
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: ({ signal }) => fetchProducts(params, signal),
    enabled: search.length >= 2,
    staleTime: PRODUCT_STALE_TIME,
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: number | undefined) {
  return useQuery({
    queryKey: productKeys.detail(id ?? -1),
    queryFn: ({ signal }) => fetchProduct(id as number, signal),
    enabled: id !== undefined,
    staleTime: PRODUCT_STALE_TIME,
  });
}
