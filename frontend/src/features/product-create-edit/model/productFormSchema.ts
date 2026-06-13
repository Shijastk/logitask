import { z } from "zod";
import { productStatusSchema, type Product, type ProductCreate } from "@/entities/product";

const MONEY_RE = /^\d+(\.\d{1,2})?$/;
const INT_RE = /^\d+$/;

/**
 * Form-facing schema. Numeric fields stay as strings here so inputs behave
 * predictably (no `Number("") === 0` surprises) and each gets a precise
 * validation message; they're parsed to numbers when building the API payload.
 */
export const productFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200, "Name is too long"),
  sku: z.string().trim().min(1, "SKU is required").max(64, "SKU is too long"),
  description: z.string().trim().max(5000, "Description is too long"),
  categoryId: z.string(),
  status: productStatusSchema,
  price: z
    .string()
    .trim()
    .min(1, "Price is required")
    .regex(MONEY_RE, "Enter a valid amount, e.g. 19.99"),
  cost: z.string().trim().regex(MONEY_RE, "Enter a valid amount, e.g. 9.50"),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3}$/, "Use a 3-letter currency code"),
  stockQuantity: z.string().trim().regex(INT_RE, "Enter a whole number"),
  lowStockThreshold: z.string().trim().regex(INT_RE, "Enter a whole number"),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

/** Seeds the form from an existing product, or sensible defaults for creation. */
export function toFormValues(product?: Product): ProductFormValues {
  return {
    name: product?.name ?? "",
    sku: product?.sku ?? "",
    description: product?.description ?? "",
    categoryId: product?.category_id != null ? String(product.category_id) : "",
    status: product?.status ?? "draft",
    price: product ? product.price.toFixed(2) : "",
    cost: product ? product.cost.toFixed(2) : "0.00",
    currency: product?.currency ?? "USD",
    stockQuantity: product ? String(product.stock_quantity) : "0",
    lowStockThreshold: product ? String(product.low_stock_threshold) : "5",
  };
}

/** Maps validated form values onto the API create/update payload shape. */
export function toPayload(values: ProductFormValues): ProductCreate {
  return {
    name: values.name,
    sku: values.sku,
    description: values.description ? values.description : null,
    category_id: values.categoryId ? Number(values.categoryId) : null,
    status: values.status,
    price: Number(values.price),
    cost: Number(values.cost),
    currency: values.currency.toUpperCase(),
    stock_quantity: Number(values.stockQuantity),
    low_stock_threshold: Number(values.lowStockThreshold),
  };
}
