import { Badge } from "@/shared/ui";
import { cn } from "@/shared/lib/utils";
import type { ProductStatus } from "../model/types";

type BadgeVariant = "success" | "warning" | "secondary";

interface StatusConfig {
  label: string;
  variant: BadgeVariant;
  dot: string;
}

// Each status carries its own semantic color (OKLCH tokens via Tailwind),
// reinforced by a status dot so meaning never rests on color alone.
const STATUS_CONFIG: Record<ProductStatus, StatusConfig> = {
  active: { label: "Active", variant: "success", dot: "bg-success" },
  draft: { label: "Draft", variant: "warning", dot: "bg-warning" },
  archived: { label: "Archived", variant: "secondary", dot: "bg-muted-foreground" },
};

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <Badge variant={config.variant} className="gap-1.5">
      <span
        className={cn("size-1.5 rounded-full", config.dot)}
        aria-hidden="true"
      />
      {config.label}
    </Badge>
  );
}
