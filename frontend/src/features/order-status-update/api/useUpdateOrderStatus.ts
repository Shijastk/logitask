import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  orderKeys,
  updateOrderStatus,
  type Order,
  type OrderStatusUpdate,
} from "@/entities/order";

interface UpdateStatusVars {
  id: number;
  payload: OrderStatusUpdate;
}

/**
 * Drives a single order through a lifecycle transition. The server is the
 * authority on the resulting payment/fulfillment side effects and the new
 * history row, so rather than guess optimistically we write the authoritative
 * response straight into the detail cache and invalidate every list to reflect
 * the moved status (and any status-filtered view it should now leave or join).
 */
export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: UpdateStatusVars) =>
      updateOrderStatus(id, payload),
    onSuccess: (order: Order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    },
  });
}
