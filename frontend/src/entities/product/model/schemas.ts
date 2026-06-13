import { z } from "zod";

// Product lifecycle, mirrored from the backend `ProductStatus` enum.
export const productStatusSchema = z.enum(["active", "draft", "archived"]);

// The backend serializes Decimal columns as JSON strings; coerce to numbers so
// the rest of the app does arithmetic and formatting on plain numbers.
const money = z.coerce.number();

// The product response embeds its category. We declare the shape locally rather
// than importing the `category` entity so the two slices stay decoupled (FSD
// forbids sideways imports between entities).
const embeddedCategorySchema = z.object({
  id: z.number(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  created_at: z.string(),
});

// A single image in a product's ordered gallery.
export const productImageSchema = z.object({
  id: z.number(),
  url: z.string(),
  position: z.number(),
});

export const productSchema = z.object({
  id: z.number(),
  name: z.string(),
  sku: z.string(),
  description: z.string().nullable(),
  category_id: z.number().nullable(),
  category: embeddedCategorySchema.nullable(),

  price: money,
  cost: money,
  currency: z.string(),

  stock_quantity: z.number(),
  low_stock_threshold: z.number(),
  is_low_stock: z.boolean(),

  status: productStatusSchema,
  image_url: z.string().nullable(),
  images: z.array(productImageSchema).default([]),

  created_at: z.string(),
  updated_at: z.string(),
});

/** Inbound payload for `POST /products`. */
export const productCreateSchema = z.object({
  name: z.string().min(1).max(200),
  sku: z.string().min(1).max(64),
  description: z.string().max(5000).nullable().optional(),
  category_id: z.number().int().nullable().optional(),
  price: z.number().nonnegative(),
  cost: z.number().nonnegative().optional(),
  currency: z.string().length(3).optional(),
  stock_quantity: z.number().int().nonnegative().optional(),
  low_stock_threshold: z.number().int().nonnegative().optional(),
  status: productStatusSchema.optional(),
  image_url: z.string().max(500).nullable().optional(),
});

/** Inbound payload for `PATCH /products/{id}` — every field optional. */
export const productUpdateSchema = productCreateSchema.partial();
