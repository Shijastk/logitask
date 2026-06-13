import type { OrderStatus } from "./types";

/**
 * Allowed forward transitions for the order lifecycle, mirrored verbatim from
 * the backend's `ORDER_STATUS_TRANSITIONS` (`schemas/enums.py`). Keeping the map
 * client-side lets the status menu offer only legal next states, so the UI never
 * sends a transition the server would reject with a 409. Order within each list
 * is intentional — it's the order actions appear in the menu.
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  draft: ["pending", "cancelled"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

/** The legal next statuses for an order, or an empty array for terminal states. */
export function allowedTransitions(status: OrderStatus): OrderStatus[] {
  return ORDER_STATUS_TRANSITIONS[status];
}

/** Whether an order is in a terminal state with no further transitions. */
export function isTerminalStatus(status: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[status].length === 0;
}
