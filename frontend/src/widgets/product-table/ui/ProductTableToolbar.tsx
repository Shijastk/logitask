import { Plus } from "lucide-react";
import { useCategories } from "@/entities/category";
import type { ProductSort, ProductStatus } from "@/entities/product";
import { Button, Select } from "@/shared/ui";
import { cn } from "@/shared/lib/utils";

export interface ProductFilterValues {
  search: string;
  categoryId?: number;
  status?: ProductStatus;
  lowStock: boolean;
  sort: ProductSort;
}

interface ProductTableToolbarProps {
  filters: ProductFilterValues;
  onCategoryChange: (categoryId?: number) => void;
  onStatusChange: (status?: ProductStatus) => void;
  onLowStockToggle: (next: boolean) => void;
  onSortChange: (sort: ProductSort) => void;
  onNewProduct: () => void;
}

const SORT_OPTIONS: Array<{ value: ProductSort; label: string }> = [
  { value: "-created_at", label: "Newest" },
  { value: "created_at", label: "Oldest" },
  { value: "name", label: "Name (A–Z)" },
  { value: "price", label: "Price (low–high)" },
  { value: "-price", label: "Price (high–low)" },
  { value: "stock_quantity", label: "Stock (low–high)" },
];

export function ProductTableToolbar({
  filters,
  onCategoryChange,
  onStatusChange,
  onLowStockToggle,
  onSortChange,
  onNewProduct,
}: ProductTableToolbarProps) {
  const categoriesQuery = useCategories();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Select
          aria-label="Filter by category"
          className="h-9 w-full text-sm sm:w-auto sm:min-w-40"
          value={filters.categoryId ?? ""}
          disabled={categoriesQuery.isLoading}
          options={[
            { value: "", label: "All categories" },
            ...(categoriesQuery.data?.map((category) => ({
              value: category.id,
              label: category.name,
            })) ?? []),
          ]}
          onValueChange={(value) =>
            onCategoryChange(value ? Number(value) : undefined)
          }
        />

        <Select
          aria-label="Filter by status"
          className="h-9 w-full text-sm sm:w-auto sm:min-w-32"
          value={filters.status ?? ""}
          options={[
            { value: "", label: "All statuses" },
            { value: "active", label: "Active" },
            { value: "draft", label: "Draft" },
            { value: "archived", label: "Archived" },
          ]}
          onValueChange={(value) =>
            onStatusChange(value ? (value as ProductStatus) : undefined)
          }
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-pressed={filters.lowStock}
          onClick={() => onLowStockToggle(!filters.lowStock)}
          className={cn(
            "col-span-2 h-9 w-full sm:w-auto",
            filters.lowStock && "border-warning/60 bg-warning/10 text-warning-foreground"
          )}
        >
          Low stock only
        </Button>

        <div className="col-span-2 flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Sort</span>
          <Select
            aria-label="Sort products"
            className="h-9 w-full text-sm sm:w-auto sm:min-w-40"
            value={filters.sort}
            options={SORT_OPTIONS}
            onValueChange={(value) => onSortChange(value as ProductSort)}
          />
        </div>
      </div>

      <Button
        onClick={onNewProduct}
        aria-label="New product"
        className={cn(
          // Mobile: circular floating action button pinned bottom-right, like a mobile app.
          "fixed bottom-6 right-5 z-30 size-14 shrink-0 rounded-full p-0 shadow-lg",
          // sm+: revert to the normal inline pill button on the right of the toolbar.
          "sm:static sm:ml-auto sm:size-auto sm:rounded-md sm:px-4 sm:py-2 sm:shadow-none"
        )}
      >
        <Plus className="size-6 sm:size-4" strokeWidth={1.5} />
        <span className="hidden sm:inline">New product</span>
      </Button>
    </div>
  );
}
