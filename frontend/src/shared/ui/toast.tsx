import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  Info,
  TriangleAlert,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";

/**
 * Self-contained toast system. A tiny module-level store backs an imperative
 * `toast.*` API (Sonner-style) so any layer — including mutation hooks in
 * `features` — can raise feedback without threading a context through props.
 * A single <Toaster /> mounted at the app root subscribes to the store and
 * renders the live region. Hand-rolled (like the other shared primitives) to
 * keep dependencies lean; entrance/exit motion is gated by the global
 * `prefers-reduced-motion` rule in the base stylesheet.
 */

export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastOptions {
  description?: string;
  /** Auto-dismiss delay in ms. Pass `Infinity` to keep it until dismissed. */
  duration?: number;
}

interface ToastRecord extends Required<Pick<ToastOptions, "duration">> {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

const DEFAULT_DURATION = 4500;

// --- store -----------------------------------------------------------------

let toasts: ToastRecord[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  // New array identity so useSyncExternalStore detects the change.
  toasts = [...toasts];
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return toasts;
}

function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  listeners.forEach((l) => l());
}

function push(variant: ToastVariant, title: string, options?: ToastOptions) {
  const id = nextId++;
  toasts.push({
    id,
    title,
    description: options?.description,
    variant,
    duration: options?.duration ?? DEFAULT_DURATION,
  });
  emit();
  return id;
}

/**
 * Imperative API. Usable from anywhere — components, mutation callbacks, etc.
 *   toast.success("Saved", { description: "Your changes are live." })
 */
export const toast = {
  success: (title: string, options?: ToastOptions) =>
    push("success", title, options),
  error: (title: string, options?: ToastOptions) =>
    push("error", title, options),
  info: (title: string, options?: ToastOptions) => push("info", title, options),
  warning: (title: string, options?: ToastOptions) =>
    push("warning", title, options),
  dismiss,
};

// --- presentation ----------------------------------------------------------

const VARIANT_META: Record<
  ToastVariant,
  { icon: LucideIcon; iconClass: string; role: "status" | "alert" }
> = {
  success: { icon: CheckCircle2, iconClass: "text-success", role: "status" },
  error: { icon: XCircle, iconClass: "text-danger", role: "alert" },
  warning: { icon: TriangleAlert, iconClass: "text-warning", role: "status" },
  info: { icon: Info, iconClass: "text-info", role: "status" },
};

function ToastItem({
  record,
  onDismiss,
}: {
  record: ToastRecord;
  onDismiss: (id: number) => void;
}) {
  const { icon: Icon, iconClass, role } = VARIANT_META[record.variant];
  // Track timer so hovering/focusing pauses auto-dismiss — users reading a
  // longer message shouldn't have it vanish mid-sentence.
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const start = () => {
    if (record.duration === Infinity) return;
    timerRef.current = setTimeout(() => onDismiss(record.id), record.duration);
  };
  const clear = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  useEffect(() => {
    start();
    return clear;
    // Re-arm only if identity changes; record fields are stable per id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role={role}
      aria-live={role === "alert" ? "assertive" : "polite"}
      onMouseEnter={clear}
      onMouseLeave={start}
      onFocus={clear}
      onBlur={start}
      className={cn(
        "pointer-events-auto flex w-full items-start gap-3 rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg",
        "animate-in fade-in slide-in-from-bottom-3 sm:slide-in-from-right-4"
      )}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", iconClass)} strokeWidth={1.75} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-snug">{record.title}</p>
        {record.description ? (
          <p className="mt-0.5 text-sm leading-snug text-muted-foreground">
            {record.description}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(record.id)}
        className="-mr-1 -mt-1 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

/**
 * Renders the active toasts into a fixed, accessible viewport. Mount once near
 * the app root. Renders nothing (and skips the portal) before the DOM is ready.
 */
export function Toaster() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return createPortal(
    <div
      // The region itself isn't interactive; individual toasts re-enable events.
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:max-w-sm sm:items-end"
    >
      {items.map((record) => (
        <ToastItem key={record.id} record={record} onDismiss={dismiss} />
      ))}
    </div>,
    document.body
  );
}
