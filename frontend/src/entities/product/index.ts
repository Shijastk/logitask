export { useProducts, useProduct, useProductSearch } from "./model/hooks";
export { productKeys } from "./model/keys";
export { ProductStatusBadge } from "./ui/ProductStatusBadge";
export {
  productSchema,
  productImageSchema,
  productStatusSchema,
  productCreateSchema,
  productUpdateSchema,
} from "./model/schemas";
export type {
  Product,
  ProductImage,
  ProductStatus,
  ProductCreate,
  ProductUpdate,
  ProductSort,
  ProductListParams,
} from "./model/types";

// Transport callers are re-exported for the feature layer's mutation hooks.
export {
  createProduct,
  updateProduct,
  archiveProduct,
  uploadProductImages,
  deleteProductImage,
  reorderProductImages,
} from "./api/productApi";
