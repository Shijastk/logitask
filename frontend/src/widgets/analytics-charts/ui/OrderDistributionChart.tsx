import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Sector } from "recharts";
import type { PieSectorDataItem } from "recharts/types/polar/Pie";
import { useOrderDistribution } from "@/entities/dashboard";
import { formatNumber, formatPercent } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { orderStatusColor, orderStatusLabel } from "../lib/chart-theme";
import { ChartCard } from "./ChartCard";

type Slice = {
  status: string;
  count: number;
  label: string;
  color: string;
  share: number;
};

export function OrderDistributionChart() {
  const { data, isLoading, isError, refetch } = useOrderDistribution();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const { total, items } = useMemo(() => {
    const sum = (data ?? []).reduce((acc, slice) => acc + slice.count, 0);
    const mapped: Slice[] = (data ?? [])
      .map((slice) => ({
        status: slice.status,
        count: slice.count,
        label: orderStatusLabel[slice.status],
        color: orderStatusColor[slice.status],
        share: sum > 0 ? slice.count / sum : 0,
      }))
      // Rank the breakdown so the largest segments read first.
      .sort((a, b) => b.count - a.count);
    return { total: sum, items: mapped };
  }, [data]);

  // The center reflects whatever the pointer is over, falling back to the
  // grand total when nothing is hovered.
  const focused = activeIndex != null ? items[activeIndex] : null;

  return (
    <ChartCard
      title="Order Distribution"
      description="Orders by current status"
      isLoading={isLoading}
      isError={isError}
      isEmpty={!isLoading && items.length === 0}
      onRetry={() => refetch()}
      height={300}
    >
      <div className="flex h-full flex-col">
        {/* Donut */}
        <div className="relative flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={items}
                dataKey="count"
                nameKey="label"
                innerRadius="62%"
                outerRadius="92%"
                paddingAngle={2}
                strokeWidth={0}
                startAngle={90}
                endAngle={-270}
                activeIndex={activeIndex ?? undefined}
                activeShape={renderActiveShape}
                onMouseEnter={(_, index) => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
              >
                {items.map((slice) => (
                  <Cell key={slice.status} fill={slice.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          {/* Center readout doubles as the hover tooltip: it stays on the total
              until a slice is hovered, then swaps to that slice's breakdown.
              Width is clamped to the donut hole so text never reaches the ring. */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="flex w-[52%] flex-col items-center text-center leading-tight">
              {focused ? (
                <>
                  <span className="flex max-w-full items-center gap-1 text-xs font-medium text-muted-foreground">
                    <span
                      className="size-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: focused.color }}
                    />
                    <span className="truncate">{focused.label}</span>
                  </span>
                  <span className="mt-0.5 text-2xl font-semibold tabular-nums">
                    {formatNumber(focused.count)}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatPercent(focused.share)}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-3xl font-semibold tabular-nums">
                    {formatNumber(total)}
                  </span>
                  <span className="mt-0.5 text-xs text-muted-foreground">
                    Total orders
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Legend — two columns of status · count, mirroring the donut colors. */}
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1">
          {items.map((slice, index) => {
            const isActive = activeIndex === index;
            const isDimmed = activeIndex != null && !isActive;
            return (
              <li
                key={slice.status}
                className={cn(
                  "flex cursor-default items-center gap-2 rounded-md px-2 py-1 text-sm transition-all duration-200",
                  isActive && "bg-muted/60",
                  isDimmed && "opacity-50"
                )}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
              >
                <span
                  className="size-2 shrink-0 rounded-full transition-transform duration-200"
                  style={{
                    backgroundColor: slice.color,
                    transform: isActive ? "scale(1.4)" : undefined,
                  }}
                  aria-hidden="true"
                />
                <span className="flex-1 truncate text-muted-foreground">
                  {slice.label}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatNumber(slice.count)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </ChartCard>
  );
}

// The hovered slice grows outward slightly for the "lift" effect.
function renderActiveShape(props: PieSectorDataItem) {
  const { outerRadius = 0 } = props;
  return <Sector {...props} outerRadius={outerRadius + 6} />;
}
