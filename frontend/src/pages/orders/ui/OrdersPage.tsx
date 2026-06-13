import { OrderTable } from "@/widgets/order-table";

export function OrdersPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        <p className="text-sm text-muted-foreground">
          Track orders — search, filter by status or date, and move them through
          their lifecycle.
        </p>
      </header>

      <OrderTable />
    </div>
  );
}
