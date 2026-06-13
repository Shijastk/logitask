import { useState } from "react";
import { Archive, ImageOff, Package, Pencil } from "lucide-react";
import {
  ProductStatusBadge,
  productStatusSchema,
  useProducts,
  type Product,
  type ProductListParams,
  type ProductSort,
  type ProductStatus,
} from "@/entities/product";
import { ProductFormSheet } from "@/features/product-create-edit";
import { ArchiveDialog } from "@/features/product-archive";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
} from "@/shared/ui";
import { useTableParams } from "@/shared/lib/hooks";
import { assetUrl } from "@/shared/lib/asset";
import { formatCurrency, formatNumber } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import {
  ProductTableToolbar,
  type ProductFilterValues,
} from "./ProductTableToolbar";

const PAGE_SIZE = 20;
const VALID_SORTS: ProductSort[] = [
  "-created_at",
  "created_at",
  "name",
  "price",
  "-price",
  "stock_quantity",
];

export function ProductTable() {
  const { get, getNumber, getBoolean, setParams } = useTableParams();

  const page = getNumber("page", 1);
  const filters: ProductFilterValues = {
    search: get("q") ?? "",
    categoryId: get("category") ? Number(get("category")) : undefined,
    status: parseStatus(get("status")),
    lowStock: getBoolean("low_stock"),
    sort: parseSort(get("sort")),
  };

  const listParams: ProductListParams = {
    page,
    pageSize: PAGE_SIZE,
    search: filters.search || undefined,
    categoryId: filters.categoryId,
    status: filters.status,
    lowStock: filters.lowStock || undefined,
    sort: filters.sort,
  };

  const productsQuery = useProducts(listParams);

  // Edit/create sheet + archive dialog state lives here; the table owns which
  // product each action targets.
  const [formOpen, setFormOpen] = useState(false);
  const [formProduct, setFormProduct] = useState<Product | undefined>(undefined);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<Product | null>(null);

  function openCreate() {
    setFormProduct(undefined);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setFormProduct(product);
    setFormOpen(true);
  }

  function openArchive(product: Product) {
    setArchiveTarget(product);
    setArchiveOpen(true);
  }

  const { data, isLoading, isError, isFetching, refetch } = productsQuery;
  const items = data?.items ?? [];
  const hasResults = items.length > 0;

  return (
    <div className="space-y-4">
      <ProductTableToolbar
        filters={filters}
        onCategoryChange={(categoryId) => setParams({ category: categoryId ?? null })}
        onStatusChange={(status) => setParams({ status: status ?? null })}
        onLowStockToggle={(next) => setParams({ low_stock: next ? true : null })}
        onSortChange={(sort) => setParams({ sort })}
        onNewProduct={openCreate}
      />

      {isError ? (
        <ErrorState
          title="Couldn't load products"
          description="The product list failed to load. Check the connection and try again."
          onRetry={() => void refetch()}
        />
      ) : isLoading ? (
        <TableSkeleton />
      ) : !hasResults ? (
        <EmptyState
          icon={Package}
          title={
            hasActiveFilters(filters)
              ? "No products match your filters"
              : "No products yet"
          }
          description={
            hasActiveFilters(filters)
              ? "Try adjusting the search or filters to widen your results."
              : "Create your first product to start building your catalog."
          }
          action={
            <Button onClick={openCreate}>
              <Package className="size-4" />
              New product
            </Button>
          }
        />
      ) : (
        <div
          className={cn(
            "space-y-4 transition-opacity",
            isFetching && "opacity-60"
          )}
          aria-busy={isFetching}
        >
          <DesktopTable
            products={items}
            onEdit={openEdit}
            onArchive={openArchive}
          />
          <MobileList
            products={items}
            onEdit={openEdit}
            onArchive={openArchive}
          />

          {data ? (
            <Pagination
              page={data.pagination.page}
              pageSize={data.pagination.page_size}
              total={data.pagination.total}
              totalPages={data.pagination.pages}
              onPageChange={(next) => setParams({ page: next }, { resetPage: false })}
            />
          ) : null}
        </div>
      )}

      <ProductFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        product={formProduct}
      />
      <ArchiveDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        product={archiveTarget}
      />
    </div>
  );
}

interface RowActionsProps {
  product: Product;
  onEdit: (product: Product) => void;
  onArchive: (product: Product) => void;
}

function DesktopTable({ products, onEdit, onArchive }: {
  products: Product[];
} & Omit<RowActionsProps, "product">) {
  return (
    <Card className="hidden overflow-hidden md:block">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Product</th>
              <th scope="col" className="px-4 py-3 font-medium">Category</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Price</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Stock</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {products.map((product) => (
              <tr key={product.id} className="transition-colors hover:bg-muted/30">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Thumbnail product={product} />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {product.name}
                      </p>
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        {product.sku}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {product.category?.name ?? "—"}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatCurrency(product.price)}
                </td>
                <td className="px-4 py-3 text-right">
                  <StockCell product={product} />
                </td>
                <td className="px-4 py-3">
                  <ProductStatusBadge status={product.status} />
                </td>
                <td className="px-4 py-3">
                  <RowActions
                    product={product}
                    onEdit={onEdit}
                    onArchive={onArchive}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function MobileList({ products, onEdit, onArchive }: {
  products: Product[];
} & Omit<RowActionsProps, "product">) {
  return (
    <div className="space-y-3 md:hidden">
      {products.map((product) => (
        <Card key={product.id} className="p-4">
          <div className="flex items-start gap-3">
            <Thumbnail product={product} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-foreground">{product.name}</p>
              <p className="truncate font-mono text-xs text-muted-foreground">
                {product.sku}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <ProductStatusBadge status={product.status} />
                <span className="text-xs text-muted-foreground">
                  {product.category?.name ?? "Uncategorized"}
                </span>
              </div>
            </div>
            <RowActions product={product} onEdit={onEdit} onArchive={onArchive} />
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-sm">
            <span className="font-medium tabular-nums">
              {formatCurrency(product.price)}
            </span>
            <StockCell product={product} />
          </div>
        </Card>
      ))}
    </div>
  );
}

function RowActions({ product, onEdit, onArchive }: RowActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        onClick={() => onEdit(product)}
        aria-label={`Edit ${product.name}`}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground hover:text-danger"
        onClick={() => onArchive(product)}
        disabled={product.status === "archived"}
        aria-label={`Archive ${product.name}`}
      >
        <Archive className="size-4" />
      </Button>
    </div>
  );
}

function Thumbnail({ product }: { product: Product }) {
  const src = assetUrl(product.image_url);
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted text-muted-foreground">
      {src ? (
        <img
          src={src}
          alt=""
          className="size-full object-cover"
          loading="lazy"
        />
      ) : product.image_url ? (
        <ImageOff className="size-4" aria-hidden="true" />
      ) : (
        <Package className="size-4" aria-hidden="true" />
      )}
    </span>
  );
}

function StockCell({ product }: { product: Product }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 tabular-nums",
        product.is_low_stock ? "text-warning-foreground" : "text-foreground"
      )}
    >
      {product.is_low_stock ? (
        <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />
      ) : null}
      {formatNumber(product.stock_quantity)}
      {product.is_low_stock ? (
        <span className="text-xs text-muted-foreground">Low</span>
      ) : null}
    </span>
  );
}

function TableSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="divide-y divide-border">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-3">
            <Skeleton className="size-10 rounded-md" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-5 w-16 rounded-md" />
          </div>
        ))}
      </div>
    </Card>
  );
}

function parseStatus(raw: string | null): ProductStatus | undefined {
  const result = productStatusSchema.safeParse(raw);
  return result.success ? result.data : undefined;
}

function parseSort(raw: string | null): ProductSort {
  return VALID_SORTS.includes(raw as ProductSort)
    ? (raw as ProductSort)
    : "-created_at";
}

function hasActiveFilters(filters: ProductFilterValues): boolean {
  return Boolean(
    filters.search ||
      filters.categoryId !== undefined ||
      filters.status !== undefined ||
      filters.lowStock
  );
}
