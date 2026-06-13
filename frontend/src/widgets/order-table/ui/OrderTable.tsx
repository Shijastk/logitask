import { useNavigate } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  fulfillmentStatusSchema,
  orderStatusSchema,
  paymentStatusSchema,
  useOrders,
  type FulfillmentStatus,
  type Order,
  type OrderListParams,
  type OrderSort,
  type OrderStatus,
  type PaymentStatus,
} from "@/entities/order";
import { OrderStatusMenu } from "@/features/order-status-update";
import {
  Card,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
} from "@/shared/ui";
import { useTableParams } from "@/shared/lib/hooks";
import { formatCurrency, formatDate, formatNumber } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import {
  OrderTableToolbar,
  type OrderFilterValues,
} from "./OrderTableToolbar";

const PAGE_SIZE = 20;
const VALID_SORTS: OrderSort[] = [
  "-created_at",
  "created_at",
  "order_number",
  "customer_name",
  "total",
  "-total",
];

export function OrderTable() {
  const navigate = useNavigate();
  const { get, getNumber, setParams } = useTableParams();

  const page = getNumber("page", 1);
  const filters: OrderFilterValues = {
    search: get("q") ?? "",
    status: parseStatus(get("status")),
    paymentStatus: parsePayment(get("payment")),
    fulfillmentStatus: parseFulfillment(get("fulfillment")),
    dateFrom: get("from") ?? "",
    dateTo: get("to") ?? "",
    sort: parseSort(get("sort")),
  };

  const listParams: OrderListParams = {
    page,
    pageSize: PAGE_SIZE,
    search: filters.search || undefined,
    status: filters.status,
    paymentStatus: filters.paymentStatus,
    fulfillmentStatus: filters.fulfillmentStatus,
    dateFrom: filters.dateFrom || undefined,
    dateTo: filters.dateTo || undefined,
    sort: filters.sort,
  };

  const { data, isLoading, isError, isFetching, refetch } = useOrders(listParams);
  const items = data?.items ?? [];
  const hasResults = items.length > 0;

  function openOrder(order: Order) {
    navigate(`/orders/${order.id}`);
  }

  return (
    <div className="space-y-4">
      <OrderTableToolbar
        filters={filters}
        onSearchChange={(value) => setParams({ q: value || null })}
        onStatusChange={(status) => setParams({ status: status ?? null })}
        onPaymentChange={(status) => setParams({ payment: status ?? null })}
        onFulfillmentChange={(status) => setParams({ fulfillment: status ?? null })}
        onDateFromChange={(value) => setParams({ from: value || null })}
        onDateToChange={(value) => setParams({ to: value || null })}
        onSortChange={(sort) => setParams({ sort })}
        onReset={() =>
          setParams({
            q: null,
            status: null,
            payment: null,
            fulfillment: null,
            from: null,
            to: null,
          })
        }
      />

      {isError ? (
        <ErrorState
          title="Couldn't load orders"
          description="The order list failed to load. Check the connection and try again."
          onRetry={() => void refetch()}
        />
      ) : isLoading ? (
        <TableSkeleton />
      ) : !hasResults ? (
        <EmptyState
          icon={ShoppingCart}
          title={
            hasActiveFilters(filters)
              ? "No orders match your filters"
              : "No orders yet"
          }
          description={
            hasActiveFilters(filters)
              ? "Try adjusting the search, status or date filters to widen your results."
              : "Orders placed by customers will appear here."
          }
        />
      ) : (
        <div
          className={cn("space-y-4 transition-opacity", isFetching && "opacity-60")}
          aria-busy={isFetching}
        >
          <DesktopTable orders={items} onOpen={openOrder} />
          <MobileList orders={items} onOpen={openOrder} />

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
    </div>
  );
}

interface RowProps {
  orders: Order[];
  onOpen: (order: Order) => void;
}

function DesktopTable({ orders, onOpen }: RowProps) {
  return (
    <Card className="hidden overflow-hidden md:block">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Order</th>
              <th scope="col" className="px-4 py-3 font-medium">Customer</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">Payment</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Items</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Total</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.map((order) => (
              <tr
                key={order.id}
                onClick={() => onOpen(order)}
                className="cursor-pointer transition-colors hover:bg-muted/30"
              >
                <td className="px-4 py-3">
                  <p className="font-mono text-xs font-medium text-foreground">
                    {order.order_number}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(order.created_at)}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <p className="truncate font-medium text-foreground">
                    {order.customer_name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {order.customer_email}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={order.status} />
                </td>
                <td className="px-4 py-3">
                  <PaymentStatusBadge status={order.payment_status} />
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                  {formatNumber(itemCount(order))}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums">
                  {formatCurrency(order.total)}
                </td>
                <td
                  className="px-4 py-3 text-right"
                  onClick={(event) => event.stopPropagation()}
                >
                  <OrderStatusMenu order={order} size="sm" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function MobileList({ orders, onOpen }: RowProps) {
  return (
    <div className="space-y-3 md:hidden">
      {orders.map((order) => (
        <Card
          key={order.id}
          onClick={() => onOpen(order)}
          className="cursor-pointer p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs font-medium text-foreground">
                {order.order_number}
              </p>
              <p className="mt-0.5 truncate text-sm text-foreground">
                {order.customer_name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {formatDate(order.created_at)}
              </p>
            </div>
            <span className="shrink-0 font-medium tabular-nums">
              {formatCurrency(order.total)}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.payment_status} />
            <span className="ml-auto text-xs text-muted-foreground">
              {formatNumber(itemCount(order))} item
              {itemCount(order) === 1 ? "" : "s"}
            </span>
          </div>
        </Card>
      ))}
    </div>
  );
}

function TableSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="divide-y divide-border">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-3">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-5 w-20 rounded-md" />
            <Skeleton className="h-5 w-16 rounded-md" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </Card>
  );
}

// Snapshot line items carry quantities; sum them for the row's item count.
function itemCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

function parseStatus(raw: string | null): OrderStatus | undefined {
  const result = orderStatusSchema.safeParse(raw);
  return result.success ? result.data : undefined;
}

function parsePayment(raw: string | null): PaymentStatus | undefined {
  const result = paymentStatusSchema.safeParse(raw);
  return result.success ? result.data : undefined;
}

function parseFulfillment(raw: string | null): FulfillmentStatus | undefined {
  const result = fulfillmentStatusSchema.safeParse(raw);
  return result.success ? result.data : undefined;
}

function parseSort(raw: string | null): OrderSort {
  return VALID_SORTS.includes(raw as OrderSort)
    ? (raw as OrderSort)
    : "-created_at";
}

function hasActiveFilters(filters: OrderFilterValues): boolean {
  return Boolean(
    filters.search ||
      filters.status !== undefined ||
      filters.paymentStatus !== undefined ||
      filters.fulfillmentStatus !== undefined ||
      filters.dateFrom ||
      filters.dateTo
  );
}
