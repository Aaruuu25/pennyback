import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ErrorBoundary } from './components/common/ErrorBoundary';

const HomePage = lazy(() => import('./views/HomePage').then((m) => ({ default: m.HomePage })));
const TodayView = lazy(() => import('./views/TodayView').then((m) => ({ default: m.TodayView })));
const InvoicesView = lazy(() => import('./views/InvoicesView').then((m) => ({ default: m.InvoicesView })));
const CustomersView = lazy(() => import('./views/CustomersView').then((m) => ({ default: m.CustomersView })));
const CustomerDetailView = lazy(() =>
  import('./views/CustomerDetailView').then((m) => ({ default: m.CustomerDetailView }))
);
const ReportsView = lazy(() => import('./views/ReportsView').then((m) => ({ default: m.ReportsView })));
const SettingsView = lazy(() => import('./views/SettingsView').then((m) => ({ default: m.SettingsView })));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const RouteFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-background text-text-secondary">
    <div className="flex items-center gap-2.5 text-xs font-medium">
      <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
      <span>Loading…</span>
    </div>
  </div>
);

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route element={<AppLayout />}>
              <Route path="/today" element={<TodayView />} />
              <Route path="/invoices" element={<InvoicesView />} />
              <Route path="/customers" element={<CustomersView />} />
              <Route path="/customers/:customerId" element={<CustomerDetailView />} />
              <Route path="/reports" element={<ReportsView />} />
              <Route path="/settings" element={<SettingsView />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
