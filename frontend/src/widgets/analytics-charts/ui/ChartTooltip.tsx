import type { ReactNode } from "react";

interface TooltipRow {
  label: string;
  value: ReactNode;
  color?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  title?: ReactNode;
  rows: TooltipRow[];
}

// Shared tooltip body styled with theme tokens so it matches both themes.
// Recharts' default tooltip is fed `title`/`rows` by each chart's content fn.
export function ChartTooltip({ active, title, rows }: ChartTooltipProps) {
  if (!active || rows.length === 0) return null;

  return (
    <div className="min-w-36 rounded-lg border border-border bg-popover px-3 py-2 text-popover-foreground shadow-lg">
      {title ? (
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">
          {title}
        </p>
      ) : null}
      <div className="space-y-1">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 text-sm"
          >
            <span className="flex items-center gap-1.5 text-muted-foreground">
              {row.color ? (
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: row.color }}
                />
              ) : null}
              {row.label}
            </span>
            <span className="font-medium tabular-nums">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
