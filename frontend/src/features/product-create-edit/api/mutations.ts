import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createProduct,
  deleteProductImage,
  productKeys,
  reorderProductImages,
  updateProduct,
  uploadProductImages,
  type ProductCreate,
  type ProductUpdate,
} from "@/entities/product";
import type { GalleryEntry } from "@/shared/ui";

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProductCreate) => createProduct(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ProductUpdate }) =>
      updateProduct(id, payload),
    onSuccess: (product) => {
      queryClient.setQueryData(productKeys.detail(product.id), product);
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() });
    },
  });
}

/**
 * Reconciles a product's image gallery against the desired ordered entry list:
 * deletes images the user removed, uploads freshly-picked files, then persists
 * the final display order. Runs the steps in sequence because each depends on
 * the previous one's result (notably the server ids assigned to new uploads).
 *
 * Returns a stable `saveImages` callback; the caller invokes it after the
 * product itself has been created/updated.
 */
export function useSaveProductImages() {
  const queryClient = useQueryClient();

  const saveImages = useCallback(
    async (
      productId: number,
      entries: GalleryEntry[],
      initialImageIds: number[]
    ): Promise<void> => {
      const survivingIds = new Set(
        entries
          .filter((e): e is Extract<GalleryEntry, { kind: "existing" }> =>
            e.kind === "existing"
          )
          .map((e) => e.id)
      );

      // 1. Delete images the user dropped from the gallery.
      const removedIds = initialImageIds.filter((id) => !survivingIds.has(id));
      for (const imageId of removedIds) {
        await deleteProductImage(productId, imageId);
      }

      // 2. Upload newly-picked files (in their on-screen order). The server
      //    appends them and returns the full gallery; the new rows are the ones
      //    we didn't already know about, in upload (= entry) order.
      const newFiles = entries
        .filter((e): e is Extract<GalleryEntry, { kind: "new" }> =>
          e.kind === "new"
        )
        .map((e) => e.file);

      const newImageIds: number[] = [];
      if (newFiles.length > 0) {
        const product = await uploadProductImages(productId, newFiles);
        const appended = product.images
          .filter((img) => !survivingIds.has(img.id))
          .sort((a, b) => a.position - b.position)
          .map((img) => img.id);
        newImageIds.push(...appended);
      }

      // 3. Map each entry to its server id and persist the final order.
      let cursor = 0;
      const orderedIds = entries
        .map((entry) =>
          entry.kind === "existing" ? entry.id : newImageIds[cursor++]
        )
        .filter((id): id is number => id !== undefined);

      if (orderedIds.length > 0) {
        await reorderProductImages(productId, orderedIds);
      }

      queryClient.removeQueries({ queryKey: productKeys.detail(productId) });
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() });
    },
    [queryClient]
  );

  return { saveImages };
}
