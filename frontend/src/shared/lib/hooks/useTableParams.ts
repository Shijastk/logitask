import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

type ParamValue = string | number | boolean | null | undefined;

export interface SetParamsOptions {
  /**
   * Reset pagination back to page 1 when the patch changes something other than
   * the page itself. Defaults to true so changing a filter never strands the
   * user on a now-empty page.
   */
  resetPage?: boolean;
}

/**
 * Drives list-screen state from the URL search params so table state is
 * shareable, bookmarkable and survives back/forward navigation. Empty/null
 * values are removed from the query string to keep URLs clean.
 */
export function useTableParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const setParams = useCallback(
    (patch: Record<string, ParamValue>, options?: SetParamsOptions) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          for (const [key, value] of Object.entries(patch)) {
            if (value === null || value === undefined || value === "") {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          }

          const touchesPage = Object.prototype.hasOwnProperty.call(patch, "page");
          if (options?.resetPage !== false && !touchesPage) {
            next.delete("page");
          }

          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  return useMemo(
    () => ({
      /** Raw string value, or null when the param is absent. */
      get: (key: string) => searchParams.get(key),
      /** Parsed integer, falling back to `fallback` when absent or invalid. */
      getNumber: (key: string, fallback: number) => {
        const raw = searchParams.get(key);
        if (raw === null) return fallback;
        const parsed = Number.parseInt(raw, 10);
        return Number.isFinite(parsed) ? parsed : fallback;
      },
      getBoolean: (key: string) => searchParams.get(key) === "true",
      setParams,
    }),
    [searchParams, setParams]
  );
}
