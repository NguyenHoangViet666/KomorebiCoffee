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
import { StyleguidePage } from '@/pages/StyleguidePage';
import { NotFoundPage } from '@/pages/NotFoundPage';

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
                path="/styleguide"
                element={
                  <StorefrontLayout>
                    <StyleguidePage />
                  </StorefrontLayout>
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
