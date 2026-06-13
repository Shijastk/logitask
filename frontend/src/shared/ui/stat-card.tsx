import * as React from "react";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Card } from "./card";
import { Skeleton } from "./skeleton";

type Accent = "warning" | "danger" | "success" | "info";

const accentGlyph: Record<Accent, string> = {
  warning: "text-warning-foreground",
  danger: "text-danger",
  success: "text-success",
  info: "text-info",
};

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  /** Muted comparison/context line beneath the value. */
  hint?: string;
  /** Fractional change vs the previous period, e.g. 0.124 → +12.4%. */
  delta?: number;
  /** Optional caption shown next to the delta chip (e.g. "vs prev 15d"). */
  deltaLabel?: string;
  /** Footer visual — a sparkline, mini-bar, or any node spanning the card. */
  chart?: React.ReactNode;
  /** Tints the icon glyph for status-style metrics (low stock, alerts). */
  accent?: Accent;
  className?: string;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  delta,
  deltaLabel,
  chart,
  accent,
  className,
}: StatCardProps) {
  const hasDelta = typeof delta === "number" && Number.isFinite(delta);
  const positive = hasDelta && delta >= 0;
  const deltaText = hasDelta
    ? (() => {
        const a = Math.abs(delta * 100);
        return a >= 100 ? `${a.toFixed(0)}%` : `${a.toFixed(1)}%`;
      })()
    : "";

  return (
    <Card
      className={cn(
        "group flex flex-col p-5 transition-shadow duration-200 hover:shadow-xs shadow-none border-none",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.07em] text-muted-foreground">
          {label}
        </span>
        {Icon ? (
          <Icon
            className={cn(
              "size-4 shrink-0",
              accent ? accentGlyph[accent] : "text-muted-foreground/60"
            )}
            aria-hidden="true"
          />
        ) : null}
      </div>

      <div className="mt-2.5 flex items-end gap-2">
        <span className="text-[1.75rem] font-semibold leading-none tracking-tight tabular-nums">
          {value}
        </span>
        {hasDelta ? (
          <span
            className={cn(
              "mb-0.5 inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums",
              positive
                ? "bg-success/12 text-success"
                : "bg-danger/12 text-danger"
            )}
          >
            {positive ? (
              <ArrowUpRight className="size-3" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="size-3" aria-hidden="true" />
            )}
            {deltaText}
          </span>
        ) : null}
      </div>

      {hint || deltaLabel ? (
        <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
          {hint}
          {hint && deltaLabel ? " · " : ""}
          {deltaLabel}
        </p>
      ) : null}

      {chart ? <div className="mt-3">{chart}</div> : null}
    </Card>
  );
}

export function StatCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="size-4 rounded" />
      </div>
      <Skeleton className="mt-4 h-7 w-24" />
      <Skeleton className="mt-2.5 h-3 w-28" />
      <Skeleton className="mt-4 h-8 w-full rounded" />
    </Card>
  );
}
