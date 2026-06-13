import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ImageOff,
  Package,
  Search,
  ShoppingCart,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useProductSearch, type Product } from "@/entities/product";
import { OrderStatusBadge, useOrderSearch, type Order } from "@/entities/order";
import { Spinner } from "@/shared/ui";
import { useDebounce } from "@/shared/lib/hooks";
import { assetUrl } from "@/shared/lib/asset";
import { formatCurrency } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";

const MIN_QUERY = 2;
const PER_GROUP = 5;

// Stable empty fallbacks so an idle query (no data yet) doesn't hand `useMemo` a
// fresh array identity every render and force the result list to rebuild.
const NO_PRODUCTS: Product[] = [];
const NO_ORDERS: Order[] = [];

interface GlobalSearchProps {
  className?: string;
}

/**
 * A single, flat result the keyboard navigation steps through. Products and
 * orders are interleaved as one list so arrow keys cross the group boundary
 * naturally; `to` is the route a selection navigates to.
 */
type Result =
  | { kind: "product"; id: number; to: string; product: Product }
  | { kind: "order"; id: number; to: string; order: Order };

/**
 * The application's universal search. Unlike a per-page filter, it lives in the
 * topbar on every screen (including the dashboard) and looks across both
 * products and orders at once, surfacing matches in a dropdown the user can
 * drive entirely from the keyboard. Selecting a product lands on the Products
 * list filtered to it; selecting an order opens that order's detail page.
 */
export function GlobalSearch({ className }: GlobalSearchProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const debounced = useDebounce(query, 300);
  const term = debounced.trim();
  const hasQuery = term.length >= MIN_QUERY;

  const productsQuery = useProductSearch(term, PER_GROUP);
  const ordersQuery = useOrderSearch(term, PER_GROUP);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const products = productsQuery.data?.items ?? NO_PRODUCTS;
  const orders = ordersQuery.data?.items ?? NO_ORDERS;

  // One flat, ordered list so a single highlight index works across both groups.
  const results = useMemo<Result[]>(
    () => [
      ...products.map<Result>((product) => ({
        kind: "product",
        id: product.id,
        to: `/products?q=${encodeURIComponent(product.sku)}`,
        product,
      })),
      ...orders.map<Result>((order) => ({
        kind: "order",
        id: order.id,
        to: `/orders/${order.id}`,
        order,
      })),
    ],
    [products, orders]
  );

  const isFetching =
    hasQuery && (productsQuery.isFetching || ordersQuery.isFetching);
  const isError = productsQuery.isError || ordersQuery.isError;
  const showPanel = open && hasQuery;

  // Reset the highlight to the top whenever the result set changes, so it never
  // points past the end of a shorter list.
  useEffect(() => {
    setActive(0);
  }, [results]);

  // Close the panel on any click outside the search container.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Cmd/Ctrl+K focuses the search from anywhere — the conventional shortcut for
  // a global command/search field.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  function go(to: string) {
    navigate(to);
    setOpen(false);
    setQuery("");
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (query) {
        setQuery("");
      } else {
        setOpen(false);
        inputRef.current?.blur();
      }
      return;
    }
    if (!showPanel || results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const choice = results[active];
      if (choice) go(choice.to);
    }
  }

  // Stable per-result option ids so the highlighted row can be reported via
  // aria-activedescendant for screen readers.
  const optionId = (index: number) => `${listboxId}-opt-${index}`;

  return (
    <div ref={containerRef} className={cn("relative w-full max-w-md", className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listboxId}
        aria-activedescendant={
          showPanel && results.length ? optionId(active) : undefined
        }
        aria-autocomplete="list"
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onInputKeyDown}
        placeholder="Search products & orders…"
        aria-label="Search products and orders"
        className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" strokeWidth={1.5} />
        </button>
      ) : null}

      {showPanel ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Search results"
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 max-h-[70vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-xl animate-in fade-in-0 slide-in-from-top-1"
        >
          {isError ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              Search failed. Check the connection and try again.
            </p>
          ) : results.length === 0 ? (
            <p className="flex items-center justify-center gap-2 px-3 py-6 text-center text-sm text-muted-foreground">
              {isFetching ? (
                <>
                  <Spinner className="size-4" />
                  Searching…
                </>
              ) : (
                <>No results for “{term}”</>
              )}
            </p>
          ) : (
            <>
              {products.length > 0 ? (
                <Group label="Products" busy={isFetching}>
                  {products.map((product, i) => (
                    <ProductRow
                      key={product.id}
                      id={optionId(i)}
                      product={product}
                      active={active === i}
                      onHover={() => setActive(i)}
                      onSelect={() => go(`/products?q=${encodeURIComponent(product.sku)}`)}
                    />
                  ))}
                </Group>
              ) : null}

              {orders.length > 0 ? (
                <Group label="Orders" busy={isFetching && products.length === 0}>
                  {orders.map((order, i) => {
                    const index = products.length + i;
                    return (
                      <OrderRow
                        key={order.id}
                        id={optionId(index)}
                        order={order}
                        active={active === index}
                        onHover={() => setActive(index)}
                        onSelect={() => go(`/orders/${order.id}`)}
                      />
                    );
                  })}
                </Group>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

function Group({
  label,
  busy,
  children,
}: {
  label: string;
  busy?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="py-1 first:pt-0.5">
      <div className="flex items-center gap-2 px-2 pb-1 pt-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
          {label}
        </span>
        {busy ? <Spinner className="size-3 text-muted-foreground" /> : null}
      </div>
      {children}
    </div>
  );
}

function Row({
  id,
  active,
  onHover,
  onSelect,
  children,
}: {
  id: string;
  active: boolean;
  onHover: () => void;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      id={id}
      role="option"
      aria-selected={active}
      // Select on pointerdown rather than click so it fires before the
      // outside-pointerdown handler can close the panel.
      onPointerDown={(event) => {
        event.preventDefault();
        onSelect();
      }}
      onMouseMove={onHover}
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm",
        active ? "bg-accent text-accent-foreground" : "text-foreground"
      )}
    >
      {children}
    </div>
  );
}

function ProductRow({
  id,
  product,
  active,
  onHover,
  onSelect,
}: {
  id: string;
  product: Product;
  active: boolean;
  onHover: () => void;
  onSelect: () => void;
}) {
  const src = assetUrl(product.image_url);
  return (
    <Row id={id} active={active} onHover={onHover} onSelect={onSelect}>
      <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted text-muted-foreground">
        {src ? (
          <img src={src} alt="" className="size-full object-cover" loading="lazy" />
        ) : product.image_url ? (
          <ImageOff className="size-3.5" aria-hidden="true" />
        ) : (
          <Package className="size-3.5" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{product.name}</p>
        <p className="truncate font-mono text-xs text-muted-foreground">
          {product.sku}
        </p>
      </div>
      <span className="shrink-0 tabular-nums text-muted-foreground">
        {formatCurrency(product.price)}
      </span>
    </Row>
  );
}

function OrderRow({
  id,
  order,
  active,
  onHover,
  onSelect,
}: {
  id: string;
  order: Order;
  active: boolean;
  onHover: () => void;
  onSelect: () => void;
}) {
  return (
    <Row id={id} active={active} onHover={onHover} onSelect={onSelect}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
        <ShoppingCart className="size-3.5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          <span className="font-mono">{order.order_number}</span>
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {order.customer_name}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <OrderStatusBadge status={order.status} />
        <span className="tabular-nums text-muted-foreground">
          {formatCurrency(order.total)}
        </span>
      </div>
    </Row>
  );
}
