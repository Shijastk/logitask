export { useOrders, useOrder, useOrderSearch } from "./model/hooks";
export { orderKeys } from "./model/keys";
export {
  ORDER_STATUS_TRANSITIONS,
  allowedTransitions,
  isTerminalStatus,
} from "./model/lifecycle";
export {
  OrderStatusBadge,
  PaymentStatusBadge,
  FulfillmentStatusBadge,
} from "./ui/OrderStatusBadge";
export {
  orderSchema,
  orderStatusSchema,
  paymentStatusSchema,
  fulfillmentStatusSchema,
  orderStatusUpdateSchema,
} from "./model/schemas";
export type {
  Order,
  OrderItem,
  OrderStatusHistory,
  OrderStatus,
  PaymentStatus,
  FulfillmentStatus,
  OrderStatusUpdate,
  OrderSort,
  OrderListParams,
} from "./model/types";

// Transport caller re-exported for the feature layer's mutation hook.
export { updateOrderStatus } from "./api/orderApi";
