import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import {
  FulfillmentStatusBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
  useOrder,
  type Order,
} from "@/entities/order";
import { OrderStatusMenu } from "@/features/order-status-update";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
} from "@/shared/ui";
import { formatCurrency, formatDateTime, formatNumber } from "@/shared/lib/format";
import { OrderTimeline } from "./OrderTimeline";

export function OrderDetailView({ orderId }: { orderId: number }) {
  const { data: order, isLoading, isError, refetch } = useOrder(orderId);

  if (isError) {
    return (
      <div className="space-y-4">
        <BackLink />
        <ErrorState
          title="Couldn't load this order"
          description="The order failed to load, or no longer exists. Check the link and try again."
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  if (isLoading || !order) {
    return <DetailSkeleton />;
  }

  return (
    <div className="space-y-6">
      <BackLink />

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-mono text-xl font-semibold tracking-tight">
            {order.order_number}
          </h1>
          <p className="text-sm text-muted-foreground">
            Placed {formatDateTime(order.created_at)}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.payment_status} />
            <FulfillmentStatusBadge status={order.fulfillment_status} />
          </div>
        </div>
        <OrderStatusMenu order={order} />
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <ItemsCard order={order} />
          <Card>
            <CardHeader>
              <CardTitle>Activity timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderTimeline history={order.status_history} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <CustomerCard order={order} />
          {order.notes ? (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm text-foreground">
                  {order.notes}
                </p>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ItemsCard({ order }: { order: Order }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Items</CardTitle>
        <p className="text-sm text-muted-foreground">
          Prices reflect the snapshot captured when the order was placed.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="pb-2 pr-4 font-medium">Product</th>
                <th scope="col" className="pb-2 pr-4 text-right font-medium">Unit price</th>
                <th scope="col" className="pb-2 pr-4 text-right font-medium">Qty</th>
                <th scope="col" className="pb-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-foreground">{item.product_name}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {item.sku}
                    </p>
                  </td>
                  <td className="py-3 pr-4 text-right tabular-nums">
                    {formatCurrency(item.unit_price)}
                  </td>
                  <td className="py-3 pr-4 text-right tabular-nums text-muted-foreground">
                    {formatNumber(item.quantity)}
                  </td>
                  <td className="py-3 text-right font-medium tabular-nums">
                    {formatCurrency(item.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="space-y-1.5 border-t border-border pt-4 text-sm">
          <TotalRow label="Subtotal" value={order.subtotal} />
          <TotalRow label="Tax" value={order.tax} />
          <TotalRow label="Shipping" value={order.shipping} />
          <div className="flex items-center justify-between border-t border-border pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatCurrency(order.total)}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

function TotalRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between text-muted-foreground">
      <dt>{label}</dt>
      <dd className="tabular-nums text-foreground">{formatCurrency(value)}</dd>
    </div>
  );
}

function CustomerCard({ order }: { order: Order }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div>
          <p className="font-medium text-foreground">{order.customer_name}</p>
          <a
            href={`mailto:${order.customer_email}`}
            className="text-primary hover:underline"
          >
            {order.customer_email}
          </a>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Shipping address
          </p>
          <p className="mt-1 whitespace-pre-line text-foreground">
            {order.shipping_address ?? "—"}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function BackLink() {
  return (
    <Link
      to="/orders"
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      Back to orders
    </Link>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-28" />
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
        <Skeleton className="h-56 rounded-xl" />
      </div>
    </div>
  );
}
