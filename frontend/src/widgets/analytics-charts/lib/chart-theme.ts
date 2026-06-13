import type { OrderStatus } from "@/entities/dashboard";

// Recharts reads these as SVG color strings; pointing at the CSS custom
// properties means the charts re-theme automatically on light/dark toggle
// without any JS recompute.
export const chartColor = {
  primary: "var(--chart-1)",
  teal: "var(--chart-2)",
  green: "var(--chart-3)",
  amber: "var(--chart-4)",
  pink: "var(--chart-5)",
  blue: "var(--chart-6)",
} as const;

export const axisColor = "var(--muted-foreground)";
export const gridColor = "var(--border)";

// A stable color per order status, reused by the donut and its legend so the
// mapping stays consistent. Tuned as a calmer, lower-chroma palette (pastel
// rather than the saturated full-spectrum chart vars) so eight slices sit
// together without clashing: cool tones flow through the happy path
// (confirmed → delivered), warm tones flag the problem states.
export const orderStatusColor: Record<OrderStatus, string> = {
  draft: "oklch(0.72 0.03 260)", // slate
  pending: "oklch(0.81 0.12 85)", // amber
  confirmed: "oklch(0.74 0.10 195)", // teal
  processing: "oklch(0.66 0.12 280)", // indigo
  shipped: "oklch(0.68 0.12 250)", // blue
  delivered: "oklch(0.72 0.13 155)", // green
  cancelled: "oklch(0.66 0.15 25)", // soft red
  returned: "oklch(0.74 0.12 55)", // orange
};

export const orderStatusLabel: Record<OrderStatus, string> = {
  draft: "Draft",
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};
