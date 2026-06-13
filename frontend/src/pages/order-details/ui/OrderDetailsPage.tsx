import { Navigate, useParams } from "react-router-dom";
import { OrderDetailView } from "@/widgets/order-detail";

export function OrderDetailsPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const id = Number(orderId);

  // Guard against a non-numeric id in the URL rather than firing a doomed
  // request; the list is the safe landing spot.
  if (!orderId || !Number.isInteger(id) || id <= 0) {
    return <Navigate to="/orders" replace />;
  }

  return <OrderDetailView orderId={id} />;
}
