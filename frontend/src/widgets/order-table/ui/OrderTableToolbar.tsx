import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type {
  FulfillmentStatus,
  OrderSort,
  OrderStatus,
  PaymentStatus,
} from "@/entities/order";
import { Button, Input, Select } from "@/shared/ui";
import { useDebounce } from "@/shared/lib/hooks";

export interface OrderFilterValues {
  search: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  fulfillmentStatus?: FulfillmentStatus;
  dateFrom: string;
  dateTo: string;
  sort: OrderSort;
}

interface OrderTableToolbarProps {
  filters: OrderFilterValues;
  onSearchChange: (value: string) => void;
  onStatusChange: (status?: OrderStatus) => void;
  onPaymentChange: (status?: PaymentStatus) => void;
  onFulfillmentChange: (status?: FulfillmentStatus) => void;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
  onSortChange: (sort: OrderSort) => void;
  onReset: () => void;
}

const STATUS_OPTIONS: Array<{ value: OrderStatus; label: string }> = [
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "returned", label: "Returned" },
];

const PAYMENT_OPTIONS: Array<{ value: PaymentStatus; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "refunded", label: "Refunded" },
  { value: "failed", label: "Failed" },
];

const FULFILLMENT_OPTIONS: Array<{ value: FulfillmentStatus; label: string }> = [
  { value: "unfulfilled", label: "Unfulfilled" },
  { value: "partial", label: "Partial" },
  { value: "fulfilled", label: "Fulfilled" },
  { value: "returned", label: "Returned" },
];

const SORT_OPTIONS: Array<{ value: OrderSort; label: string }> = [
  { value: "-created_at", label: "Newest" },
  { value: "created_at", label: "Oldest" },
  { value: "-total", label: "Total (high–low)" },
  { value: "total", label: "Total (low–high)" },
  { value: "order_number", label: "Order #" },
  { value: "customer_name", label: "Customer (A–Z)" },
];

export function OrderTableToolbar({
  filters,
  onSearchChange,
  onStatusChange,
  onPaymentChange,
  onFulfillmentChange,
  onDateFromChange,
  onDateToChange,
  onSortChange,
  onReset,
}: OrderTableToolbarProps) {
  const hasFilters =
    Boolean(filters.search) ||
    filters.status !== undefined ||
    filters.paymentStatus !== undefined ||
    filters.fulfillmentStatus !== undefined ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <OrderSearch value={filters.search} onChange={onSearchChange} />

        <Select
          aria-label="Filter by order status"
          className="h-8 w-auto min-w-36 text-xs"
          value={filters.status ?? ""}
          options={[{ value: "", label: "All statuses" }, ...STATUS_OPTIONS]}
          onValueChange={(value) =>
            onStatusChange(value ? (value as OrderStatus) : undefined)
          }
        />

        <Select
          aria-label="Filter by payment status"
          className="h-8 w-auto min-w-36 text-xs"
          value={filters.paymentStatus ?? ""}
          options={[{ value: "", label: "All payments" }, ...PAYMENT_OPTIONS]}
          onValueChange={(value) =>
            onPaymentChange(value ? (value as PaymentStatus) : undefined)
          }
        />

        <Select
          aria-label="Filter by fulfillment status"
          className="h-8 w-auto min-w-36 text-xs"
          value={filters.fulfillmentStatus ?? ""}
          options={[{ value: "", label: "All fulfillment" }, ...FULFILLMENT_OPTIONS]}
          onValueChange={(value) =>
            onFulfillmentChange(value ? (value as FulfillmentStatus) : undefined)
          }
        />

        <DateRange
          from={filters.dateFrom}
          to={filters.dateTo}
          onFromChange={onDateFromChange}
          onToChange={onDateToChange}
        />

        {hasFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8"
            onClick={onReset}
          >
            <X className="size-3.5" />
            Clear
          </Button>
        ) : null}

        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Sort</span>
          <Select
            aria-label="Sort orders"
            className="h-8 w-auto min-w-40 text-xs"
            value={filters.sort}
            options={SORT_OPTIONS}
            onValueChange={(value) => onSortChange(value as OrderSort)}
          />
        </div>
      </div>
    </div>
  );
}

function OrderSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [term, setTerm] = useState(value);
  const debounced = useDebounce(term, 350);
  const inputRef = useRef<HTMLInputElement>(null);

  // Commit the debounced term to the URL once typing pauses, so we issue one
  // request when the user stops rather than one per keystroke. Guarded against
  // the committed value so seeding the field — or an external reset — never
  // re-issues the same search (which would needlessly bounce back to page 1).
  useEffect(() => {
    if (debounced !== value) onChange(debounced);
  }, [debounced, value, onChange]);

  // Mirror external changes (the toolbar's Clear button) back into the field.
  useEffect(() => {
    setTerm(value);
  }, [value]);

  return (
    <div className="relative w-full sm:w-64">
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <Input
        ref={inputRef}
        type="search"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder="Search order # or customer…"
        aria-label="Search orders by number or customer"
        className="h-8 pl-8 pr-8 text-xs"
      />
      {term ? (
        <button
          type="button"
          onClick={() => {
            setTerm("");
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" strokeWidth={1.5} />
        </button>
      ) : null}
    </div>
  );
}

function DateRange({
  from,
  to,
  onFromChange,
  onToChange,
}: {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Input
        type="date"
        aria-label="Orders from date"
        value={from}
        max={to || undefined}
        onChange={(event) => onFromChange(event.target.value)}
        className="h-8 w-auto text-xs"
      />
      <span className="text-xs text-muted-foreground">to</span>
      <Input
        type="date"
        aria-label="Orders to date"
        value={to}
        min={from || undefined}
        onChange={(event) => onToChange(event.target.value)}
        className="h-8 w-auto text-xs"
      />
    </div>
  );
}
