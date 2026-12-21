import { lazy, Suspense, useCallback, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { LenisProvider } from '@/components/motion/LenisProvider';
import { Preloader } from '@/components/motion/Preloader';
import { StorefrontLayout } from '@/components/layout/StorefrontLayout';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Skeleton, ToastViewport } from '@/components/ui/EditorialPrimitives';
import { HomePage } from '@/pages/HomePage';
import { MenuPage } from '@/pages/MenuPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { OrderTrackingPage } from '@/pages/OrderTrackingPage';
import { TableDineInPage } from '@/pages/TableDineInPage';
import { ReservationsPage } from '@/pages/ReservationsPage';
import { ReservationConfirmPage } from '@/pages/ReservationConfirmPage';
import { AccountPage } from '@/pages/AccountPage';
import { AccountLoginPage } from '@/pages/AccountLoginPage';
import { AccountRegisterPage } from '@/pages/AccountRegisterPage';
import { StyleguidePage } from '@/pages/StyleguidePage';
import { NotFoundPage } from '@/pages/NotFoundPage';

// Code-split Admin portal chunks (keeps Recharts & @dnd-kit out of the storefront bundle!)
const AdminLayout = lazy(() =>
  import('@/components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminOrdersPage = lazy(() =>
  import('@/pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage })),
);
const AdminMenuPage = lazy(() =>
  import('@/pages/admin/AdminMenuPage').then((m) => ({ default: m.AdminMenuPage })),
);
const AdminTablesPage = lazy(() =>
  import('@/pages/admin/AdminTablesPage').then((m) => ({ default: m.AdminTablesPage })),
);
const AdminTablesPrintPage = lazy(() =>
  import('@/pages/admin/AdminTablesPrintPage').then((m) => ({ default: m.AdminTablesPrintPage })),
);
const AdminReservationsPage = lazy(() =>
  import('@/pages/admin/AdminReservationsPage').then((m) => ({ default: m.AdminReservationsPage })),
);
const AdminStatsPage = lazy(() =>
  import('@/pages/admin/AdminStatsPage').then((m) => ({ default: m.AdminStatsPage })),
);
const AdminStaffPage = lazy(() =>
  import('@/pages/admin/AdminStaffPage').then((m) => ({ default: m.AdminStaffPage })),
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })),
);
const AdminVouchersPage = lazy(() =>
  import('@/pages/admin/AdminVouchersPage').then((m) => ({ default: m.AdminVouchersPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AdminFallback() {
  return (
    <div className="min-h-screen bg-paper p-10">
      <Skeleton className="h-12 w-56 mb-6" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}

export function App() {
  const [introDone, setIntroDone] = useState(false);
  const handleIntroComplete = useCallback(() => setIntroDone(true), []);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <LenisProvider>
            <Preloader onComplete={handleIntroComplete} />
            <ErrorBoundary>
              <Suspense fallback={<AdminFallback />}>
                <Routes>
                <Route
                  path="/"
                  element={
                    <StorefrontLayout>
                      <HomePage introDone={introDone} />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/menu"
                  element={
                    <StorefrontLayout>
                      <MenuPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/cart"
                  element={
                    <StorefrontLayout>
                      <CartPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <StorefrontLayout>
                      <CheckoutPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/orders/track/:trackingToken"
                  element={
                    <StorefrontLayout>
                      <OrderTrackingPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/t/:qrToken"
                  element={
                    <StorefrontLayout>
                      <TableDineInPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/reservations"
                  element={
                    <StorefrontLayout>
                      <ReservationsPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/reservations/:code"
                  element={
                    <StorefrontLayout>
                      <ReservationConfirmPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/account"
                  element={
                    <StorefrontLayout>
                      <AccountPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/account/login"
                  element={
                    <StorefrontLayout>
                      <AccountLoginPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/account/register"
                  element={
                    <StorefrontLayout>
                      <AccountRegisterPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/styleguide"
                  element={
                    <StorefrontLayout>
                      <StyleguidePage />
                    </StorefrontLayout>
                  }
                />

                {/* Admin routes */}
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route
                  path="/admin"
                  element={
                    <AdminLayout>
                      <AdminDashboardPage />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/orders"
                  element={
                    <AdminLayout>
                      <AdminOrdersPage />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/menu"
                  element={
                    <AdminLayout>
                      <AdminMenuPage />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/tables"
                  element={
                    <AdminLayout>
                      <AdminTablesPage />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/tables/print"
                  element={
                    <AdminLayout>
                      <AdminTablesPrintPage />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/reservations"
                  element={
                    <AdminLayout>
                      <AdminReservationsPage />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/stats"
                  element={
                    <AdminLayout adminOnly>
                      <AdminStatsPage />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/vouchers"
                  element={
                    <AdminLayout adminOnly>
                      <AdminVouchersPage />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/staff"
                  element={
                    <AdminLayout adminOnly>
                      <AdminStaffPage />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <AdminLayout adminOnly>
                      <AdminSettingsPage />
                    </AdminLayout>
                  }
                />

                <Route
                  path="*"
                  element={
                    <StorefrontLayout>
                      <NotFoundPage />
                    </StorefrontLayout>
                  }
                />
                </Routes>
              </Suspense>
            </ErrorBoundary>
            <ToastViewport />
          </LenisProvider>
        </BrowserRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
}
