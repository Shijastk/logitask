import type { z } from "zod";
import type {
  productCreateSchema,
  productImageSchema,
  productSchema,
  productStatusSchema,
  productUpdateSchema,
} from "./schemas";

export type ProductStatus = z.infer<typeof productStatusSchema>;
export type ProductImage = z.infer<typeof productImageSchema>;
export type Product = z.infer<typeof productSchema>;
export type ProductCreate = z.infer<typeof productCreateSchema>;
export type ProductUpdate = z.infer<typeof productUpdateSchema>;

/**
 * Sort keys accepted by the list endpoint. The values are the raw query strings
 * the backend whitelists (a leading `-` means descending), kept verbatim so they
 * round-trip cleanly through the URL.
 */
export type ProductSort =
  | "-created_at"
  | "created_at"
  | "name"
  | "price"
  | "-price"
  | "stock_quantity";

/** Decoded filter/pagination state for a product list query. */
export interface ProductListParams {
  page: number;
  pageSize: number;
  search?: string;
  categoryId?: number;
  status?: ProductStatus;
  lowStock?: boolean;
  sort?: ProductSort;
}
