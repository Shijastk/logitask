import { client, type Page } from "@/shared/api";
import { productSchema } from "../model/schemas";
import type {
  Product,
  ProductCreate,
  ProductListParams,
  ProductUpdate,
} from "../model/types";

// Transport layer for the product resource. Read callers parse responses
// through the zod schema so contract drift fails loudly here; mutation callers
// are consumed by the feature-layer hooks that own cache concerns.

const pageSchema = (raw: unknown): Page<Product> => {
  const envelope = raw as Page<unknown>;
  return {
    items: envelope.items.map((item) => productSchema.parse(item)),
    pagination: envelope.pagination,
  };
};

export async function fetchProducts(
  params: ProductListParams,
  signal?: AbortSignal
): Promise<Page<Product>> {
  const { data } = await client.get("/products", {
    signal,
    params: {
      page: params.page,
      page_size: params.pageSize,
      search: params.search || undefined,
      category_id: params.categoryId,
      status: params.status,
      low_stock: params.lowStock || undefined,
      sort: params.sort,
    },
  });
  return pageSchema(data);
}

export async function fetchProduct(
  id: number,
  signal?: AbortSignal
): Promise<Product> {
  const { data } = await client.get(`/products/${id}`, { signal });
  return productSchema.parse(data);
}

export async function createProduct(payload: ProductCreate): Promise<Product> {
  const { data } = await client.post("/products", payload);
  return productSchema.parse(data);
}

export async function updateProduct(
  id: number,
  payload: ProductUpdate
): Promise<Product> {
  const { data } = await client.patch(`/products/${id}`, payload);
  return productSchema.parse(data);
}

export async function archiveProduct(id: number): Promise<Product> {
  const { data } = await client.post(`/products/${id}/archive`);
  return productSchema.parse(data);
}

/** Append one or more images to a product's gallery (in the order given). */
export async function uploadProductImages(
  id: number,
  files: File[]
): Promise<Product> {
  const form = new FormData();
  for (const file of files) form.append("files", file);
  const { data } = await client.post(`/products/${id}/images`, form);
  return productSchema.parse(data);
}

/** Remove a single image from a product's gallery. */
export async function deleteProductImage(
  id: number,
  imageId: number
): Promise<Product> {
  const { data } = await client.delete(`/products/${id}/images/${imageId}`);
  return productSchema.parse(data);
}

/** Persist a new display order for a product's gallery. */
export async function reorderProductImages(
  id: number,
  imageIds: number[]
): Promise<Product> {
  const { data } = await client.put(`/products/${id}/images/order`, {
    image_ids: imageIds,
  });
  return productSchema.parse(data);
}
