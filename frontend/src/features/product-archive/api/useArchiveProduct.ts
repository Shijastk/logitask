import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Page } from "@/shared/api";
import { archiveProduct, productKeys, type Product } from "@/entities/product";

type ListSnapshot = Array<[readonly unknown[], Page<Product> | undefined]>;

/**
 * Archives a product optimistically: every cached list immediately reflects the
 * `archived` status, and the snapshot is restored if the request fails. A final
 * invalidation reconciles with the server (e.g. when an "active only" filter
 * should now drop the row entirely).
 */
export function useArchiveProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => archiveProduct(id),

    onMutate: async (id): Promise<{ snapshots: ListSnapshot }> => {
      await queryClient.cancelQueries({ queryKey: productKeys.lists() });

      const snapshots = queryClient.getQueriesData<Page<Product>>({
        queryKey: productKeys.lists(),
      });

      for (const [key, data] of snapshots) {
        if (!data) continue;
        queryClient.setQueryData<Page<Product>>(key, {
          ...data,
          items: data.items.map((item) =>
            item.id === id ? { ...item, status: "archived" } : item
          ),
        });
      }

      return { snapshots };
    },

    onError: (_error, _id, context) => {
      context?.snapshots.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
    },

    onSettled: (product) => {
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() });
      if (product) {
        queryClient.setQueryData(productKeys.detail(product.id), product);
      }
    },
  });
}
