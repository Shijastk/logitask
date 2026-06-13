import {
  KpiGrid,
  LatestOrders,
  OrderDistributionChart,
  SalesTrendChart,
  TopProducts,
} from "@/widgets/analytics-charts";

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          An overview of products, orders and revenue.
        </p>
      </header>

      <KpiGrid />

      {/* Revenue trend takes the wider column; distribution sits alongside it. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SalesTrendChart />
        </div>
        <OrderDistributionChart />
      </div>

      {/* Recent activity sits beside the best-selling products leaderboard. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <LatestOrders />
        </div>
        <TopProducts />
      </div>
    </div>
  );
}
