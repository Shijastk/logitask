import { OrderStatusBadge, type OrderStatus, type OrderStatusHistory } from "@/entities/order";
import { cn } from "@/shared/lib/utils";
import { formatDateTime } from "@/shared/lib/format";

// Rail dot colour by status group, so the eye can scan the lifecycle at a
// glance: green = completed, red = cancelled/returned, indigo = in progress.
function dotClass(status: OrderStatus): string {
  if (status === "delivered") return "bg-success";
  if (status === "cancelled" || status === "returned") return "bg-danger";
  return "bg-primary";
}

/**
 * Vertical activity timeline of an order's status history. Entries render oldest
 * first so the rail reads as the order's progression top to bottom; the opening
 * entry has no `from_status`, every later one shows where it moved from.
 */
export function OrderTimeline({ history }: { history: OrderStatusHistory[] }) {
  if (history.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No status history recorded yet.
      </p>
    );
  }

  const entries = [...history].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  return (
    <ol className="relative space-y-6">
      {entries.map((entry, index) => {
        const isLast = index === entries.length - 1;
        return (
          <li key={entry.id} className="relative flex gap-4">
            {/* Rail: the connecting line stops at the final node. */}
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "mt-1 size-3 shrink-0 rounded-full ring-4 ring-background",
                  dotClass(entry.to_status)
                )}
                aria-hidden="true"
              />
              {!isLast ? (
                <span className="mt-1 w-px flex-1 bg-border" aria-hidden="true" />
              ) : null}
            </div>

            <div className="flex-1 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={entry.to_status} />
                {entry.from_status ? (
                  <span className="text-xs text-muted-foreground">
                    from {entry.from_status}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Order created
                  </span>
                )}
              </div>
              {entry.note ? (
                <p className="mt-1.5 text-sm text-foreground">{entry.note}</p>
              ) : null}
              <time
                dateTime={entry.created_at}
                className="mt-1 block text-xs text-muted-foreground"
              >
                {formatDateTime(entry.created_at)}
              </time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
