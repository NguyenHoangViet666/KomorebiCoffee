import { useCallback, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { LenisProvider } from '@/components/motion/LenisProvider';
import { Preloader } from '@/components/motion/Preloader';
import { StorefrontLayout } from '@/components/layout/StorefrontLayout';
import { ToastViewport } from '@/components/ui/EditorialPrimitives';
import { HomePage } from '@/pages/HomePage';
import { MenuPage } from '@/pages/MenuPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { OrderTrackingPage } from '@/pages/OrderTrackingPage';
import { TableDineInPage } from '@/pages/TableDineInPage';
import { ReservationsPage } from '@/pages/ReservationsPage';
import { ReservationConfirmPage } from '@/pages/ReservationConfirmPage';
import { StyleguidePage } from '@/pages/StyleguidePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminMenuPage } from '@/pages/admin/AdminMenuPage';
import { AdminTablesPage } from '@/pages/admin/AdminTablesPage';
import { AdminTablesPrintPage } from '@/pages/admin/AdminTablesPrintPage';
import { AdminReservationsPage } from '@/pages/admin/AdminReservationsPage';
import { AdminStatsPage } from '@/pages/admin/AdminStatsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const [introDone, setIntroDone] = useState(false);
  const handleIntroComplete = useCallback(() => setIntroDone(true), []);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <LenisProvider>
            <Preloader onComplete={handleIntroComplete} />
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
                path="/styleguide"
                element={
                  <StorefrontLayout>
                    <StyleguidePage />
                  </StorefrontLayout>
                }
              />

              {/* Admin routes (no preloader, no Lenis smooth scroll inside panels) */}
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
                path="*"
                element={
                  <StorefrontLayout>
                    <NotFoundPage />
                  </StorefrontLayout>
                }
              />
            </Routes>
            <ToastViewport />
          </LenisProvider>
        </BrowserRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
}
