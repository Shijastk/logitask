import { ChevronRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  OrderStatusBadge,
  useOrders,
  type Order,
} from "@/entities/order";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
} from "@/shared/ui";
import { formatCurrency } from "@/shared/lib/format";

const LIMIT = 6;

/**
 * Compact recent-orders list. A row layout (rather than a wide table) keeps the
 * essentials — who, what, how much, status — readable inside the dashboard's
 * narrow column without horizontal overflow or clipped status badges.
 */
export function LatestOrders() {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useOrders({
    page: 1,
    pageSize: LIMIT,
    sort: "-created_at",
  });

  const orders = data?.items ?? [];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0 p-5">
        <div className="space-y-1">
          <CardTitle className="text-base">Latest Orders</CardTitle>
          <CardDescription>Most recent orders across the store</CardDescription>
        </div>
        <Link
          to="/orders"
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          View all
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      {isError ? (
        <div className="p-5 pt-0">
          <ErrorState
            description="We couldn't load recent orders."
            onRetry={() => refetch()}
          />
        </div>
      ) : isLoading ? (
        <ListSkeleton />
      ) : orders.length === 0 ? (
        <div className="m-5 mt-0 flex h-40 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
          No orders recorded yet.
        </div>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {orders.map((order) => (
            <li key={order.id}>
              <button
                type="button"
                onClick={() => navigate(`/orders/${order.id}`)}
                className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/40"
              >
                <Avatar name={order.customer_name} />

                <span className="min-w-0 flex-1">
                  <span className="truncate text-sm font-medium">
                    {order.customer_name}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {productSummary(order)}
                  </span>
                </span>

                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-sm font-semibold tabular-nums">
                    {formatCurrency(order.total)}
                  </span>
                  <OrderStatusBadge status={order.status} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Initials avatar — deterministic tint derived from the name. */
function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  // Hash the name to one of the chart hues so avatars are colourful but stable.
  const hue = [...name].reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 6;

  return (
    <span
      className="flex size-8 shrink-0 items-center justify-center rounded-full text-[0.625rem] font-semibold text-white"
      style={{ backgroundColor: `var(--chart-${hue + 1})` }}
      aria-hidden="true"
    >
      {initials || "?"}
    </span>
  );
}

function productSummary(order: Order): string {
  const first = order.items[0]?.product_name ?? "—";
  const extra = order.items.length - 1;
  return extra > 0 ? `${first} +${extra} more` : first;
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-border border-t border-border">
      {Array.from({ length: LIMIT }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 px-5 py-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-20 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}
