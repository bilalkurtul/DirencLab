import React, { useState } from 'react';
import {
  Activity,
  Boxes,
  Calculator,
  Cpu,
  GitBranch,
  Home,
  Lightbulb,
  Menu,
  Moon,
  Palette,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useI18n } from '../i18n';
import { useAppState } from '../storage/state';

export type RouteId =
  | 'dashboard'
  | 'color-code'
  | 'series-parallel'
  | 'optimizer'
  | 'e-series'
  | 'voltage-divider'
  | 'led'
  | 'tolerance'
  | 'stock'
  | 'extra-tools'
  | 'settings';

export const NAV_ITEMS: Array<{
  id: RouteId;
  labelKey: keyof ReturnType<typeof useI18n>['t']['nav'];
  Icon: React.ElementType;
  highlight?: boolean;
}> = [
  { id: 'dashboard', labelKey: 'dashboard', Icon: Home },
  { id: 'optimizer', labelKey: 'optimizer', Icon: Sparkles, highlight: true },
  { id: 'color-code', labelKey: 'colorCode', Icon: Palette },
  { id: 'series-parallel', labelKey: 'seriesParallel', Icon: GitBranch },
  { id: 'e-series', labelKey: 'eSeries', Icon: Sliders },
  { id: 'voltage-divider', labelKey: 'voltageDivider', Icon: Activity },
  { id: 'led', labelKey: 'led', Icon: Lightbulb },
  { id: 'tolerance', labelKey: 'tolerance', Icon: ShieldCheck },
  { id: 'stock', labelKey: 'stock', Icon: Boxes },
  { id: 'extra-tools', labelKey: 'extraTools', Icon: Calculator },
  { id: 'settings', labelKey: 'settings', Icon: Settings },
];

export const Layout: React.FC<{
  activeRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  children: React.ReactNode;
}> = ({ activeRoute, onNavigate, children }) => {
  const { t, toggleLanguage } = useI18n();
  const { settings, updateSettings, stock } = useAppState();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleTheme = () =>
    updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });

  const selectRoute = (route: RouteId) => {
    onNavigate(route);
    setDrawerOpen(false);
  };

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 h-16 border-b shrink-0" style={{ borderColor: 'var(--dl-border)' }}>
        <BrandMark className="w-8 h-8 shrink-0" />
        <div className="min-w-0">
          <div className="text-base font-bold leading-tight tracking-tight">
            Direnç<span style={{ color: 'var(--dl-accent)' }}>Lab</span>
          </div>
          <div className="text-[10px] font-mono-num uppercase tracking-wider truncate" style={{ color: 'var(--dl-ink-muted)' }}>
            v1.0 · Bilal Kurtul
          </div>
        </div>
        <button
          type="button"
          className="ml-auto lg:hidden p-1.5 rounded-lg"
          onClick={() => setDrawerOpen(false)}
          aria-label={t.common.close}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1" aria-label="Primary navigation">
        {NAV_ITEMS.map(({ id, labelKey, Icon, highlight }) => {
          const active = activeRoute === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => selectRoute(id)}
              aria-current={active ? 'page' : undefined}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left"
              style={{
                backgroundColor: active ? 'var(--dl-accent-soft)' : 'transparent',
                color: active ? 'var(--dl-accent)' : 'var(--dl-ink-muted)',
              }}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate flex-1">{t.nav[labelKey]}</span>
              {highlight && !active && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--dl-amber)' }}
                />
              )}
              {id === 'stock' && (
                <span className="text-[11px] font-mono-num px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--dl-surface-alt)', color: 'var(--dl-ink-muted)' }}>
                  {stock.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div
        className="px-4 py-3 border-t text-[11px] flex items-center justify-between"
        style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-ink-muted)' }}
      >
        <span className="flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5" style={{ color: 'var(--dl-accent)' }} />
          {t.app.offlineReady}
        </span>
        <span className="font-mono-num">{settings.defaultSeries}</span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--dl-bg)' }}>
      {/* Desktop sidebar */}
      <aside
        className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen border-r"
        style={{ backgroundColor: 'var(--dl-surface)', borderColor: 'var(--dl-border)' }}
      >
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative w-64 max-w-[82vw] h-full border-r shadow-xl"
            style={{ backgroundColor: 'var(--dl-surface)', borderColor: 'var(--dl-border)' }}
          >
            {navContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="h-16 sticky top-0 z-30 border-b px-4 lg:px-6 flex items-center gap-3 backdrop-blur-sm"
          style={{
            backgroundColor: settings.theme === 'dark' ? 'rgba(18, 26, 36, 0.88)' : 'rgba(255, 255, 255, 0.88)',
            borderColor: 'var(--dl-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden p-2 rounded-lg dl-btn-secondary"
            aria-label="Menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="lg:hidden flex items-center gap-2">
            <BrandMark className="w-6 h-6" />
            <span className="font-bold text-sm">
              Direnç<span style={{ color: 'var(--dl-accent)' }}>Lab</span>
            </span>
          </div>

          <div className="hidden sm:block text-xs truncate" style={{ color: 'var(--dl-ink-muted)' }}>
            {t.app.tagline}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="dl-btn-secondary px-2.5 py-1.5 text-xs font-mono-num"
              aria-label="Switch language"
            >
              {t.app.switchLang}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="dl-btn-secondary p-2"
              aria-label={settings.theme === 'dark' ? t.app.themeLight : t.app.themeDark}
              title={settings.theme === 'dark' ? t.app.themeLight : t.app.themeDark}
            >
              {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-7 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
