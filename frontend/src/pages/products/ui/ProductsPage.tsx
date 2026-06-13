import { ProductTable } from "@/widgets/product-table";

export function ProductsPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
        <p className="text-sm text-muted-foreground">
          Manage your catalog — search, filter, edit and archive products.
        </p>
      </header>

      <ProductTable />
    </div>
  );
}
