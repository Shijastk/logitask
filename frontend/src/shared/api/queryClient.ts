import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./types";

/**
 * App-wide TanStack Query client. Defaults favor a calm UI: a sensible base
 * staleTime (overridden per-endpoint in the entity hooks), no refetch on every
 * window focus, and no retries on 4xx client errors — only on transient
 * network/5xx failures.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          return false;
        }
        return failureCount < 2;
      },
    },
    mutations: {
      retry: false,
    },
  },
});
