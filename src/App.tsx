import React, { useEffect, useState } from 'react';
import { Layout, type RouteId } from './components/Layout';
import { AppStateProvider } from './storage/state';
import { I18nProvider } from './i18n';
import { DashboardPage } from './pages/DashboardPage';
import { ColorCodePage } from './pages/ColorCodePage';
import { SeriesParallelPage } from './pages/SeriesParallelPage';
import { OptimizerPage } from './pages/OptimizerPage';
import { ESeriesPage } from './pages/ESeriesPage';
import { VoltageDividerPage } from './pages/VoltageDividerPage';
import { LedPage } from './pages/LedPage';
import { TolerancePage } from './pages/TolerancePage';
import { StockPage } from './pages/StockPage';
import { ExtraToolsPage } from './pages/ExtraToolsPage';
import { SettingsPage } from './pages/SettingsPage';

const VALID_ROUTES: RouteId[] = [
  'dashboard',
  'color-code',
  'series-parallel',
  'optimizer',
  'e-series',
  'voltage-divider',
  'led',
  'tolerance',
  'stock',
  'extra-tools',
  'settings',
];

function getInitialRoute(): RouteId {
  const hash = window.location.hash.replace(/^#\/?/, '') as RouteId;
  return VALID_ROUTES.includes(hash) ? hash : 'dashboard';
}

const AppContent: React.FC = () => {
  const [route, setRoute] = useState<RouteId>(getInitialRoute);

  useEffect(() => {
    const onHashChange = () => setRoute(getInitialRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (next: RouteId) => {
    setRoute(next);
    if (window.location.hash !== `#/${next}`) {
      window.location.hash = `#/${next}`;
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const renderPage = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardPage onNavigate={navigate} />;
      case 'color-code':
        return <ColorCodePage />;
      case 'series-parallel':
        return <SeriesParallelPage />;
      case 'optimizer':
        return <OptimizerPage onNavigate={navigate} />;
      case 'e-series':
        return <ESeriesPage />;
      case 'voltage-divider':
        return <VoltageDividerPage />;
      case 'led':
        return <LedPage />;
      case 'tolerance':
        return <TolerancePage />;
      case 'stock':
        return <StockPage />;
      case 'extra-tools':
        return <ExtraToolsPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return (
    <Layout activeRoute={route} onNavigate={navigate}>
      {renderPage()}
    </Layout>
  );
};

export const App: React.FC = () => (
  <AppStateProvider>
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  </AppStateProvider>
);

export default App;
