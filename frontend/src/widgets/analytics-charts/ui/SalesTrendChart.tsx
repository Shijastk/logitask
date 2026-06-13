import { useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSalesTrend } from "@/entities/dashboard";
import { cn } from "@/shared/lib/utils";
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatShortDate,
} from "@/shared/lib/format";
import { axisColor, chartColor, gridColor } from "../lib/chart-theme";
import { ChartCard } from "./ChartCard";
import { ChartTooltip } from "./ChartTooltip";

const RANGES = [
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
] as const;

export function SalesTrendChart() {
  const [days, setDays] = useState(30);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const { data, isLoading, isError, refetch } = useSalesTrend(days);

  const points = data ?? [];
  const total = points.reduce((sum, p) => sum + p.revenue, 0);

  return (
    <ChartCard
      title="Revenue"
      // The headline total sits in the description slot so it reads as a hero
      // number under the title, mirroring premium analytics dashboards.
      description={`${formatCurrency(total)} over the last ${days} days`}
      isLoading={isLoading}
      isError={isError}
      isEmpty={!isLoading && points.length === 0}
      onRetry={() => refetch()}
      height={300}
      action={
        <div
          role="group"
          aria-label="Select date range"
          className="inline-flex rounded-lg bg-muted p-0.5"
        >
          {RANGES.map((range) => (
            <button
              key={range.days}
              type="button"
              onClick={() => setDays(range.days)}
              aria-pressed={days === range.days}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                days === range.days
                  ? "bg-card text-foreground shadow-sm ring-1 ring-border/60"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {range.label}
            </button>
          ))}
        </div>
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={points}
          margin={{ top: 8, right: 8, left: 4, bottom: 0 }}
          onMouseMove={(state) => {
            const next = state?.activeTooltipIndex;
            setActiveIndex(typeof next === "number" ? next : null);
          }}
          onMouseLeave={() => setActiveIndex(null)}
          barCategoryGap="12%"
        >
          <CartesianGrid
            vertical={false}
            stroke={gridColor}
            strokeDasharray="4 4"
          />
          <XAxis
            dataKey="date"
            tickFormatter={formatShortDate}
            tickLine={false}
            axisLine={false}
            tick={{ fill: axisColor, fontSize: 12 }}
            minTickGap={20}
          />
          <YAxis
            width={56}
            tickFormatter={(value: number) => formatCompactCurrency(value)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: axisColor, fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: "transparent" }}
            content={({ active, payload, label }) => {
              const point = payload?.[0]?.payload as
                | { revenue: number; orders: number }
                | undefined;
              return (
                <ChartTooltip
                  active={active}
                  title={
                    typeof label === "string" ? formatShortDate(label) : label
                  }
                  rows={
                    point
                      ? [
                          {
                            label: "Revenue",
                            value: formatCurrency(point.revenue),
                            color: chartColor.primary,
                          },
                          {
                            label: "Orders",
                            value: formatNumber(point.orders),
                          },
                        ]
                      : []
                  }
                />
              );
            }}
          />
          <Bar dataKey="revenue" radius={[4, 4, 0, 0]} maxBarSize={48}>
            {points.map((_, index) => (
              <Cell
                key={index}
                fill={chartColor.primary}
                fillOpacity={
                  activeIndex === null ? 0.85 : activeIndex === index ? 1 : 0.25
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
