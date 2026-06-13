import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  OrderStatusBadge,
  allowedTransitions,
  type Order,
  type OrderStatus,
} from "@/entities/order";
import { ApiError } from "@/shared/api";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  Spinner,
  Textarea,
  toast,
} from "@/shared/ui";
import { cn } from "@/shared/lib/utils";
import { useUpdateOrderStatus } from "../api/useUpdateOrderStatus";

interface OrderStatusMenuProps {
  order: Order;
  /** Which edge of the trigger the menu aligns to. Defaults to `end`. */
  align?: "start" | "end";
  size?: "default" | "sm";
}

/**
 * Action menu that offers only the transitions legal from the order's current
 * status (per the shared lifecycle map), so the UI can't ask the server for a
 * move it would reject. Choosing a transition opens a confirmation step where an
 * optional note can be attached before the mutation fires; the mutation hook
 * handles cache invalidation on success.
 */
export function OrderStatusMenu({
  order,
  align = "end",
  size = "default",
}: OrderStatusMenuProps) {
  const transitions = allowedTransitions(order.status);
  const terminal = transitions.length === 0;

  const [menuOpen, setMenuOpen] = useState(false);
  const [target, setTarget] = useState<OrderStatus | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close the menu on an outside click or Escape, the two behaviours users
  // expect from any popover. Escape also returns focus to the trigger.
  useEffect(() => {
    if (!menuOpen) return;

    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  function choose(next: OrderStatus) {
    setMenuOpen(false);
    setTarget(next);
  }

  return (
    <div ref={containerRef} className="relative">
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        size={size}
        disabled={terminal}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        title={terminal ? "This order has reached a final status" : undefined}
        onClick={() => setMenuOpen((open) => !open)}
      >
        Update status
        <ChevronDown className="size-4" />
      </Button>

      {menuOpen ? (
        <div
          role="menu"
          aria-label="Move order to"
          className={cn(
            "absolute z-20 mt-2 min-w-56 overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-lg",
            align === "end" ? "right-0" : "left-0"
          )}
        >
          <p className="px-2 py-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Move to
          </p>
          {transitions.map((next, index) => (
            <button
              key={next}
              ref={index === 0 ? (node) => node?.focus() : undefined}
              type="button"
              role="menuitem"
              onClick={() => choose(next)}
              className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              <OrderStatusBadge status={next} />
              <ChevronRight
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      ) : null}

      <ConfirmTransitionDialog
        order={order}
        target={target}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}

function ConfirmTransitionDialog({
  order,
  target,
  onClose,
}: {
  order: Order;
  target: OrderStatus | null;
  onClose: () => void;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mutation = useUpdateOrderStatus();

  // Reset the note and any prior error each time a new transition is opened.
  useEffect(() => {
    if (target) {
      setNote("");
      setError(null);
    }
  }, [target]);

  function submit() {
    if (!target) return;
    setError(null);
    const nextStatus = target;
    mutation.mutate(
      { id: order.id, payload: { status: target, note: note.trim() || null } },
      {
        onSuccess: () => {
          onClose();
          toast.success(`Order ${order.order_number} updated`, {
            description: `Status changed to ${statusLabel(nextStatus)}.`,
          });
        },
        onError: (err) => {
          setError(
            err instanceof ApiError
              ? err.detail
              : "Couldn't update the order status. Please try again."
          );
        },
      }
    );
  }

  return (
    <Dialog
      open={target !== null}
      onOpenChange={(next) => (mutation.isPending ? null : next || onClose())}
    >
      <DialogContent
        onInteractOutside={(event) => mutation.isPending && event.preventDefault()}
        onEscapeKeyDown={(event) => mutation.isPending && event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Update order status</DialogTitle>
          <DialogDescription>
            Move {order.order_number} from{" "}
            <span className="font-medium text-foreground">
              {statusLabel(order.status)}
            </span>{" "}
            to{" "}
            <span className="font-medium text-foreground">
              {target ? statusLabel(target) : ""}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="status-note">Note (optional)</Label>
          <Textarea
            id="status-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Add context for this change — visible in the order timeline."
            maxLength={2000}
            disabled={mutation.isPending}
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger"
          >
            {error}
          </p>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending ? <Spinner /> : null}
            Confirm change
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function statusLabel(status: OrderStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}
