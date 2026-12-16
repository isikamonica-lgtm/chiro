import { lazy, Suspense } from "react";
import type { ReactNode } from "react";
import { AppExperience, RoutePending } from "@/components/shared/AppExperience";
import { Link, Navigate, Route, Routes, useLocation } from "react-router";
import { useSession, useSessionProfileSync } from "@/features/auth/session";
import { BrowseLayout } from "@/layouts/BrowseLayout";
import { ShopperFlowLayout } from "@/layouts/ShopperFlowLayout";
import { HomePage } from "@/pages/shopper/HomePage";
import { PendingShopperPage } from "@/pages/shopper/PendingShopperPage";
import { ProductsPage } from "@/pages/shopper/ProductsPage";
import { CartToast } from "@/pages/shopper/CartToast";
import { RecentFinds } from "@/pages/shopper/RecentFinds";
import { AdminPortal } from "@/pages/admin/AdminPortal";
import { VendorPortal } from "@/pages/vendor/VendorPortal";
import { TaskerPortal } from "@/pages/tasker/TaskerPortal";

const ProductDetailsPage = lazy(
  () => import("@/pages/shopper/ProductDetailsPage"),
);

const AccountPage = lazy(() => import("@/pages/shopper/AccountPage"));
const WishlistPage = lazy(() => import("@/pages/shopper/WishlistPage"));

const AuthPage = lazy(() => import("@/pages/auth/AuthPage"));

const CheckoutPage = lazy(() => import("@/pages/shopper/CheckoutPage"));
const CheckoutConfirmationPage = lazy(
  () => import("@/pages/shopper/CheckoutConfirmationPage"),
);

const CartPage = lazy(() => import("@/pages/shopper/CartPage"));
const AdminVendorsPage = lazy(() => import("@/pages/admin/AdminVendorsPage"));
const AdminOrdersPage = lazy(() => import("@/pages/admin/AdminOrdersPage"));
const AdminUsersPage = lazy(() => import("@/pages/admin/AdminUsersPage"));
const AdminLocationsPage = lazy(
  () => import("@/pages/admin/AdminLocationsPage"),
);
const AdminCategoriesPage = lazy(
  () => import("@/pages/admin/AdminCategoriesPage"),
);
const VendorMediaPage = lazy(() => import("@/pages/vendor/VendorMediaPage"));
const VendorProductsPage = lazy(() => import("@/pages/vendor/VendorProductsPage"));
const ServicesPage = lazy(() => import("@/pages/shopper/ServicesPage"));
const ErrandsPage = lazy(() => import("@/pages/shopper/ErrandsPage"));
const SellPage = lazy(() => import("@/pages/shopper/SellPage"));
const PublicStorePage = lazy(() => import("@/pages/shopper/PublicStorePage"));
const LiveProductDetailsPage = lazy(
  () => import("@/pages/shopper/LiveProductDetailsPage"),
);
const ServiceRequestsPage = lazy(
  () => import("@/pages/shopper/ServiceRequestsPage"),
);
const ServiceBookingPage = lazy(
  () => import("@/pages/shopper/ServiceBookingPage"),
);
const ServiceDetailsPage = lazy(
  () => import("@/pages/shopper/ServiceDetailsPage"),
);

const pendingRoutes = [{ path: "/help", title: "Help & support" }];

function PortalGuard({
  allowedRole,
  children,
}: {
  allowedRole: string;
  children: ReactNode;
}) {
  const session = useSession();
  const location = useLocation();

  // No active session: send the user to sign in.
  if (!session) {
    return <Navigate to="/sign-in" replace state={{ from: location }} />;
  }

  // Signed in, but does not have permission for this portal.
  if (session.user.role.toUpperCase() !== allowedRole) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function App() {
  useSessionProfileSync();
  return (
    <>
      <CartToast />
      <AppExperience>
        <Suspense fallback={<RoutePending />}>
          <Routes>
            <Route
              path="/admin"
              element={
                <PortalGuard allowedRole="ADMIN">
                  <AdminPortal />
                </PortalGuard>
              }
            />
            <Route
              path="/admin/vendors"
              element={
                <PortalGuard allowedRole="ADMIN">
                  <AdminVendorsPage />
                </PortalGuard>
              }
            />
            <Route path="/admin/users" element={
              <PortalGuard allowedRole="ADMIN"><AdminUsersPage /></PortalGuard>
            } />
            <Route path="/admin/orders" element={
              <PortalGuard allowedRole="ADMIN"><AdminOrdersPage /></PortalGuard>
            } />
            <Route
              path="/admin/locations"
              element={
                <PortalGuard allowedRole="ADMIN">
                  <AdminLocationsPage />
                </PortalGuard>
              }
            />
            <Route
              path="/admin/categories"
              element={
                <PortalGuard allowedRole="ADMIN">
                  <AdminCategoriesPage />
                </PortalGuard>
              }
            />

            <Route
              path="/vendor"
              element={
                <PortalGuard allowedRole="VENDOR">
                  <VendorPortal />
                </PortalGuard>
              }
            />
            <Route
              path="/vendor/products"
              element={
                <PortalGuard allowedRole="VENDOR">
                  <VendorProductsPage />
                </PortalGuard>
              }
            />
            <Route
              path="/vendor/insights"
              element={
                <PortalGuard allowedRole="VENDOR">
                  <VendorPortal />
                </PortalGuard>
              }
            />
            <Route
              path="/vendor/media"
              element={
                <PortalGuard allowedRole="VENDOR">
                  <VendorMediaPage />
                </PortalGuard>
              }
            />

            <Route
              path="/tasker"
              element={
                <PortalGuard allowedRole="RIDER">
                  <TaskerPortal />
                </PortalGuard>
              }
            />
            <Route
              path="/tasker/tasks"
              element={
                <PortalGuard allowedRole="RIDER">
                  <TaskerPortal />
                </PortalGuard>
              }
            />
            <Route
              path="/tasker/history"
              element={
                <PortalGuard allowedRole="RIDER">
                  <TaskerPortal />
                </PortalGuard>
              }
            />
            <Route
              path="/rider"
              element={
                <PortalGuard allowedRole="RIDER">
                  <TaskerPortal />
                </PortalGuard>
              }
            />
            <Route
              path="/rider/tasks"
              element={
                <PortalGuard allowedRole="RIDER">
                  <TaskerPortal />
                </PortalGuard>
              }
            />
            <Route
              path="/rider/history"
              element={
                <PortalGuard allowedRole="RIDER">
                  <TaskerPortal />
                </PortalGuard>
              }
            />

            <Route path="/" element={<HomePage />} />
            <Route
              path="/sign-in"
              element={<AuthPage key="login" mode="login" />}
            />
            <Route
              path="/sign-up"
              element={<AuthPage key="register" mode="register" />}
            />
            <Route element={<BrowseLayout />}>
              <Route
                path="/service-requests"
                element={<ServiceRequestsPage />}
              />
              <Route
                path="/services/:serviceId/book"
                element={<ServiceBookingPage />}
              />
              <Route
                path="/services/:serviceId"
                element={<ServiceDetailsPage />}
              />
              <Route path="/products" element={<ProductsPage />} />
              <Route
                path="/products/live/:apiId"
                element={<LiveProductDetailsPage />}
              />
              <Route
                path="/products/:productId"
                element={<ProductDetailsPage />}
              />
              <Route
                path="/recent"
                element={<RecentFinds placement="page" />}
              />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/errands" element={<ErrandsPage />} />
              <Route path="/sell" element={<SellPage />} />
              <Route path="/vendors/:vendorId" element={<PublicStorePage />} />
            </Route>
            <Route element={<ShopperFlowLayout />}>
              <Route path="/wishlist" element={<WishlistPage standalone />} />
              <Route path="/account/*" element={<AccountPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route
                path="/checkout/:checkoutId"
                element={<CheckoutConfirmationPage />}
              />

              <Route path="/cart" element={<CartPage />} />
              {pendingRoutes.map(({ path, title }) => (
                <Route
                  key={path}
                  path={path}
                  element={<PendingShopperPage title={title} />}
                />
              ))}
            </Route>
            <Route
              path="*"
              element={
                <main className="flex min-h-dvh flex-col items-center justify-center p-6 text-center">
                  <h1 className="text-4xl font-bold tracking-tight">
                    Page not found
                  </h1>
                  <Link
                    to="/"
                    className="mt-4 font-semibold underline underline-offset-4"
                  >
                    Back to Chiro
                  </Link>
                </main>
              }
            />
          </Routes>
        </Suspense>
      </AppExperience>
    </>
  );
}

export default App;
