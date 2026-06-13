import { ChevronRight, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { useTopProducts } from "@/entities/dashboard";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
} from "@/shared/ui";
import { formatCurrency, formatNumber } from "@/shared/lib/format";

const LIMIT = 5;

/**
 * Top-selling products by units sold. The list mirrors LatestOrders' card
 * styling; each row carries a track bar scaled against the best-selling product
 * so relative performance reads at a glance without a separate chart.
 */
export function TopProducts() {
  const { data, isLoading, isError, refetch } = useTopProducts(LIMIT);

  const products = data ?? [];
  // Scale bars against the strongest seller so the leader fills the track.
  const maxUnits = products.reduce((m, p) => Math.max(m, p.units_sold), 0);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0 p-5">
        <div className="space-y-1">
          <CardTitle className="text-base">Top Products</CardTitle>
          <CardDescription>Best sellers by units sold</CardDescription>
        </div>
        <Link
          to="/products"
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          View all
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      {isError ? (
        <div className="p-5 pt-0">
          <ErrorState
            description="We couldn't load top products."
            onRetry={() => refetch()}
          />
        </div>
      ) : isLoading ? (
        <ListSkeleton />
      ) : products.length === 0 ? (
        <div className="m-5 mt-0 flex h-40 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
          No sales recorded yet.
        </div>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {products.map((product, index) => (
            <li
              key={product.product_id ?? `${product.sku}-${index}`}
              className="flex items-center gap-3 px-5 py-3"
            >
              <Rank position={index + 1} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">
                    {product.name}
                  </span>
                  <span className="shrink-0 text-sm font-medium tabular-nums">
                    {formatCurrency(product.revenue)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="font-mono text-[0.6875rem] text-muted-foreground">
                    {product.sku}
                  </span>
                  <UnitsBar value={product.units_sold} max={maxUnits} />
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {formatNumber(product.units_sold)} sold
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Numbered rank chip; the leader gets a trophy accent. */
function Rank({ position }: { position: number }) {
  if (position === 1) {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-warning/15 text-warning">
        <Trophy className="size-3.5" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
      {position}
    </span>
  );
}

function UnitsBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <span className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-muted sm:block">
      <span
        className="block h-full rounded-full bg-primary"
        style={{ width: `${pct}%` }}
      />
    </span>
  );
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-border border-t border-border">
      {Array.from({ length: LIMIT }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 px-5 py-3">
          <Skeleton className="size-7 rounded-md" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}
