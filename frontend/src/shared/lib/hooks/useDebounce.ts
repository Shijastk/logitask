import { useEffect, useState } from "react";

/**
 * Returns a copy of `value` that only updates after it has stayed unchanged for
 * `delay` ms. Used to throttle the products search box so we issue one request
 * when the user pauses, not one per keystroke.
 */
export function useDebounce<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
