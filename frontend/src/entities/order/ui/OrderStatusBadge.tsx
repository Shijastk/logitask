import { Badge } from "@/shared/ui";
import { cn } from "@/shared/lib/utils";
import type {
  FulfillmentStatus,
  OrderStatus,
  PaymentStatus,
} from "../model/types";

type BadgeVariant = "default" | "secondary" | "success" | "warning" | "danger";

interface StatusConfig {
  label: string;
  variant: BadgeVariant;
  dot: string;
}

// Dot color per badge variant, so meaning is carried by a shape + text and
// never rests on color alone (color-blind safe). The variants themselves map to
// the OKLCH semantic tokens defined in the Tailwind theme.
const DOT: Record<BadgeVariant, string> = {
  default: "bg-primary",
  secondary: "bg-muted-foreground",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

const ORDER_STATUS: Record<OrderStatus, StatusConfig> = {
  draft: { label: "Draft", variant: "secondary", dot: DOT.secondary },
  pending: { label: "Pending", variant: "warning", dot: DOT.warning },
  confirmed: { label: "Confirmed", variant: "default", dot: DOT.default },
  processing: { label: "Processing", variant: "default", dot: DOT.default },
  shipped: { label: "Shipped", variant: "default", dot: DOT.default },
  delivered: { label: "Delivered", variant: "success", dot: DOT.success },
  cancelled: { label: "Cancelled", variant: "danger", dot: DOT.danger },
  returned: { label: "Returned", variant: "secondary", dot: DOT.secondary },
};

const PAYMENT_STATUS: Record<PaymentStatus, StatusConfig> = {
  pending: { label: "Pending", variant: "warning", dot: DOT.warning },
  paid: { label: "Paid", variant: "success", dot: DOT.success },
  refunded: { label: "Refunded", variant: "secondary", dot: DOT.secondary },
  failed: { label: "Failed", variant: "danger", dot: DOT.danger },
};

const FULFILLMENT_STATUS: Record<FulfillmentStatus, StatusConfig> = {
  unfulfilled: { label: "Unfulfilled", variant: "secondary", dot: DOT.secondary },
  partial: { label: "Partial", variant: "warning", dot: DOT.warning },
  fulfilled: { label: "Fulfilled", variant: "success", dot: DOT.success },
  returned: { label: "Returned", variant: "danger", dot: DOT.danger },
};

function StatusPill({ config }: { config: StatusConfig }) {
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

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <StatusPill config={ORDER_STATUS[status]} />;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <StatusPill config={PAYMENT_STATUS[status]} />;
}

export function FulfillmentStatusBadge({ status }: { status: FulfillmentStatus }) {
  return <StatusPill config={FULFILLMENT_STATUS[status]} />;
}
