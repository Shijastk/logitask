import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { RootLayout } from "./RootLayout";
import { RouteFallback } from "./RouteFallback";

// Route-level code splitting: each page is its own chunk, loaded on demand and
// framed by a Suspense skeleton.
const DashboardPage = lazy(() =>
  import("@/pages/dashboard").then((m) => ({ default: m.DashboardPage }))
);
const ProductsPage = lazy(() =>
  import("@/pages/products").then((m) => ({ default: m.ProductsPage }))
);
const OrdersPage = lazy(() =>
  import("@/pages/orders").then((m) => ({ default: m.OrdersPage }))
);
const OrderDetailsPage = lazy(() =>
  import("@/pages/order-details").then((m) => ({ default: m.OrderDetailsPage }))
);

function lazyRoute(element: React.ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: lazyRoute(<DashboardPage />) },
      { path: "products", element: lazyRoute(<ProductsPage />) },
      { path: "orders", element: lazyRoute(<OrdersPage />) },
      { path: "orders/:orderId", element: lazyRoute(<OrderDetailsPage />) },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
