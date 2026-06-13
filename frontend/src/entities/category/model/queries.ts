import { useQuery } from "@tanstack/react-query";
import { fetchCategories } from "../api/categoryApi";
import { categoryKeys } from "./keys";

// Categories change rarely, so they can stay fresh for a long while and back
// every filter dropdown and the product form without refetching.
export function useCategories() {
  return useQuery({
    queryKey: categoryKeys.list(),
    queryFn: ({ signal }) => fetchCategories(signal),
    staleTime: 10 * 60_000,
  });
}
