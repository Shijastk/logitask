import { Boxes, Receipt, ShoppingCart, Wallet } from "lucide-react";
import { useDashboardSummary, useSalesTrend } from "@/entities/dashboard";
import { ErrorState, Sparkline, StatCard, StatCardSkeleton } from "@/shared/ui";
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
} from "@/shared/lib/format";
import { chartColor } from "../lib/chart-theme";

const SKELETON_COUNT = 4;
const TREND_DAYS = 30;

/**
 * Trailing momentum: the most recent week against the week before it. A trailing
 * window (rather than first-half vs second-half) keeps both sides populated, so
 * the figure stays believable instead of exploding off a near-zero early base.
 * Returns undefined when the prior window is empty or the swing is so large it's
 * noise rather than signal.
 */
function momentum(series: number[]): number | undefined {
  const n = series.length;
  if (n < 4) return undefined;
  const w = Math.min(7, Math.floor(n / 2));
  const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
  const curr = sum(series.slice(n - w));
  const prev = sum(series.slice(n - 2 * w, n - w));
  if (prev <= 0) return undefined;
  const delta = (curr - prev) / prev;
  return Math.abs(delta) > 5 ? undefined : delta;
}

export function KpiGrid() {
  const summary = useDashboardSummary();
  const trend = useSalesTrend(TREND_DAYS);

  if (summary.isError) {
    return (
      <ErrorState
        title="Couldn't load metrics"
        description="The dashboard summary failed to load."
        onRetry={() => summary.refetch()}
      />
    );
  }

  if (summary.isLoading || !summary.data) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const data = summary.data;
  const points = trend.data ?? [];
  const revenueSeries = points.map((p) => p.revenue);
  const ordersSeries = points.map((p) => p.orders);
  const aovSeries = points.map((p) => (p.orders > 0 ? p.revenue / p.orders : 0));

  // Inventory health — active vs low-stock vs inactive, as shares of the catalogue.
  const inactive = Math.max(0, data.total_products - data.active_products);
  const healthy = Math.max(0, data.active_products - data.low_stock_products);
  const pct = (n: number) =>
    data.total_products > 0 ? (n / data.total_products) * 100 : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Total Revenue"
        value={formatCompactCurrency(data.total_revenue)}
        icon={Wallet}
        delta={momentum(revenueSeries)}
        hint={formatCurrency(data.total_revenue)}
        chart={
          <Sparkline data={revenueSeries} color={chartColor.primary} className="h-9" />
        }
      />
      <StatCard
        label="Total Orders"
        value={formatNumber(data.total_orders)}
        icon={ShoppingCart}
        delta={momentum(ordersSeries)}
        hint={`${formatNumber(data.pending_orders)} pending`}
        chart={
          <Sparkline data={ordersSeries} color={chartColor.teal} className="h-9" />
        }
      />
      <StatCard
        label="Avg. Order Value"
        value={formatCurrency(data.average_order_value)}
        icon={Receipt}
        delta={momentum(aovSeries)}
        hint="Per completed order"
        chart={
          <Sparkline data={aovSeries} color={chartColor.pink} className="h-9" />
        }
      />
      <StatCard
        label="Inventory"
        value={formatNumber(data.active_products)}
        icon={Boxes}
        accent={data.low_stock_products > 0 ? "warning" : undefined}
        hint={`${formatNumber(data.active_products)} active · ${formatNumber(data.low_stock_products)} low · ${formatNumber(inactive)} inactive`}
        chart={
          <div className="space-y-2">
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
              <span
                className="h-full bg-success"
                style={{ width: `${pct(healthy)}%` }}
              />
              <span
                className="h-full bg-warning"
                style={{ width: `${pct(data.low_stock_products)}%` }}
              />
              <span
                className="h-full bg-muted-foreground/30"
                style={{ width: `${pct(inactive)}%` }}
              />
            </div>
            <p className="text-[0.6875rem] text-muted-foreground">
              of {formatNumber(data.total_products)} total products
            </p>
          </div>
        }
      />
    </div>
  );
}
