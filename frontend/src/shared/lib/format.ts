// Display formatters shared across charts, cards and tables. Kept dependency-free
// (Intl only) so they're cheap to call inside render and easy to test.

const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const fullCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactNumber = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const fullNumber = new Intl.NumberFormat("en-US");

/** `$1,250.00` — exact value, used where precision matters (totals, AOV). */
export function formatCurrency(value: number | string): string {
  return fullCurrency.format(toNumber(value));
}

/** `$1.2M` — abbreviated, used on KPI cards and chart axes. */
export function formatCompactCurrency(value: number | string): string {
  return compactCurrency.format(toNumber(value));
}

/** `12,480` — grouped integer. */
export function formatNumber(value: number | string): string {
  return fullNumber.format(toNumber(value));
}

/** `12.5K` — abbreviated count for dense displays. */
export function formatCompactNumber(value: number | string): string {
  return compactNumber.format(toNumber(value));
}

/** `Jun 13` — short axis/label date from an ISO date string. */
export function formatShortDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** `Jun 13, 2026` — medium date for tables and summaries. */
export function formatDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** `Jun 13, 2026, 2:30 PM` — full timestamp for the order activity timeline. */
export function formatDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** `0` → `0%`, `0.124` → `12.4%`. Signed for delta display. */
export function formatPercent(value: number, signed = false): string {
  const formatted = `${(value * 100).toFixed(1)}%`;
  if (signed && value > 0) return `+${formatted}`;
  return formatted;
}

function toNumber(value: number | string): number {
  const n = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(n) ? n : 0;
}
