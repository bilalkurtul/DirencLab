import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Boxes,
  Calculator,
  GitBranch,
  Lightbulb,
  Palette,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { encodeResistanceToBands } from '../core/colorCode';
import { findNearestInSeries } from '../core/eSeries';
import { formatResistance, formatSignedPercent, parseResistance } from '../core/units';
import { ResistorSvg } from '../components/ResistorSvg';
import { FieldLabel, MetricTile, PageHeader, Badge } from '../components/ui';
import { type RouteId } from '../components/Layout';
import { useI18n } from '../i18n';
import { useAppState } from '../storage/state';

export const DashboardPage: React.FC<{ onNavigate: (route: RouteId) => void }> = ({ onNavigate }) => {
  const { t } = useI18n();
  const { settings, stock, savedOptimizations, deleteSavedOptimization } = useAppState();
  const [quickInput, setQuickInput] = useState('4k7');

  const parsed = useMemo(() => parseResistance(quickInput), [quickInput]);
  const valid = Number.isFinite(parsed) && parsed > 0;
  const encoded4 = useMemo(() => (valid ? encodeResistanceToBands(parsed, 4, 5) : null), [parsed, valid]);
  const nearest = useMemo(
    () => (valid ? findNearestInSeries(parsed, settings.defaultSeries) : null),
    [parsed, valid, settings.defaultSeries],
  );

  const totalPieces = useMemo(() => stock.reduce((acc, item) => acc + item.quantity, 0), [stock]);

  const moduleCards: Array<{
    route: RouteId;
    title: string;
    desc: string;
    Icon: React.ElementType;
    accent?: boolean;
  }> = [
    {
      route: 'optimizer',
      title: t.nav.optimizer,
      desc: t.dashboard.cardDesc.optimizer,
      Icon: Sparkles,
      accent: true,
    },
    { route: 'color-code', title: t.nav.colorCode, desc: t.dashboard.cardDesc.colorCode, Icon: Palette },
    { route: 'series-parallel', title: t.nav.seriesParallel, desc: t.dashboard.cardDesc.seriesParallel, Icon: GitBranch },
    { route: 'e-series', title: t.nav.eSeries, desc: t.dashboard.cardDesc.eSeries, Icon: Sliders },
    { route: 'voltage-divider', title: t.nav.voltageDivider, desc: t.dashboard.cardDesc.voltageDivider, Icon: Activity },
    { route: 'led', title: t.nav.led, desc: t.dashboard.cardDesc.led, Icon: Lightbulb },
    { route: 'tolerance', title: t.nav.tolerance, desc: t.dashboard.cardDesc.tolerance, Icon: ShieldCheck },
    { route: 'stock', title: t.nav.stock, desc: t.dashboard.cardDesc.stock, Icon: Boxes },
    { route: 'extra-tools', title: t.nav.extraTools, desc: t.dashboard.cardDesc.extraTools, Icon: Calculator },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.dashboard.title}
        subtitle={t.dashboard.subtitle}
        actions={
          <button
            type="button"
            onClick={() => onNavigate('optimizer')}
            className="dl-btn-primary px-4 py-2 text-sm inline-flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            {t.dashboard.goOptimizer}
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricTile label={t.dashboard.stockItems} value={String(stock.length)} tone="accent" />
        <MetricTile label={t.dashboard.totalPieces} value={String(totalPieces)} />
        <MetricTile label={t.dashboard.activeSeries} value={settings.defaultSeries} />
        <MetricTile label={t.dashboard.savedRuns} value={String(savedOptimizations.length)} />
      </div>

      {/* Quick Lookup */}
      <div className="dl-card p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--dl-ink)' }}>
              {t.dashboard.quickCalcTitle}
            </h2>
            <div>
              <FieldLabel htmlFor="quick-r-input">{t.dashboard.quickCalcHint}</FieldLabel>
              <input
                id="quick-r-input"
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                className="dl-input w-full px-3 py-2 text-sm font-mono-num"
                placeholder="4k7"
              />
            </div>
            {valid && nearest ? (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="text-[11px]" style={{ color: 'var(--dl-ink-muted)' }}>
                    {t.common.value}
                  </div>
                  <div className="text-base font-bold font-mono-num" style={{ color: 'var(--dl-accent)' }}>
                    {formatResistance(parsed)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px]" style={{ color: 'var(--dl-ink-muted)' }}>
                    {`${t.dashboard.nearestIn} (${settings.defaultSeries})`}
                  </div>
                  <div className="text-base font-bold font-mono-num">
                    {formatResistance(nearest.closest)}{' '}
                    <span className="text-xs font-normal" style={{ color: 'var(--dl-ink-muted)' }}>
                      {formatSignedPercent(nearest.closestErrorPercent, 2)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs" style={{ color: 'var(--dl-danger)' }}>
                {t.common.invalidValue}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col items-center justify-center rounded-xl p-3" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
            {encoded4 ? (
              <>
                <div className="w-full max-w-md">
                  <ResistorSvg bandCount={4} bands={encoded4.bands} compact />
                </div>
                <div className="text-[11px] font-mono-num mt-1" style={{ color: 'var(--dl-ink-muted)' }}>
                  {`${t.dashboard.bands4}: ${formatResistance(encoded4.actualOhms)} ±${encoded4.tolerancePercent}%`}
                </div>
              </>
            ) : (
              <div className="text-xs py-8" style={{ color: 'var(--dl-ink-muted)' }}>
                {t.common.invalidValue}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Module Grid */}
      <section>
        <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--dl-ink)' }}>
          {t.dashboard.toolsTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {moduleCards.map(({ route, title, desc, Icon, accent }) => (
            <button
              key={route}
              type="button"
              onClick={() => onNavigate(route)}
              className="dl-card p-4 text-left transition-all hover:-translate-y-0.5 flex flex-col gap-2.5 group"
              style={accent ? { borderColor: 'var(--dl-accent)' } : undefined}
            >
              <div className="flex items-center justify-between">
                <span
                  className="w-9 h-9 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: accent ? 'var(--dl-accent-soft)' : 'var(--dl-surface-alt)',
                    color: accent ? 'var(--dl-accent)' : 'var(--dl-ink)',
                  }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <ArrowRight
                  className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                  style={{ color: 'var(--dl-ink-muted)' }}
                />
              </div>
              <div>
                <div className="font-semibold text-sm">{title}</div>
                <div className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--dl-ink-muted)' }}>
                  {desc}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Saved Optimizations */}
      <section className="dl-card p-5">
        <h2 className="text-sm font-semibold mb-3">{t.dashboard.recentOptimizations}</h2>
        {savedOptimizations.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--dl-ink-muted)' }}>
            {t.dashboard.noHistory}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b text-left" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-ink-muted)' }}>
                  <th className="py-2 pr-3">{t.optimizer.targetOhms}</th>
                  <th className="py-2 pr-3">{t.optimizer.colExpr}</th>
                  <th className="py-2 pr-3">{t.optimizer.colEquiv}</th>
                  <th className="py-2 pr-3">{t.optimizer.colError}</th>
                  <th className="py-2 pr-3">{t.optimizer.colTopo}</th>
                  <th className="py-2 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {savedOptimizations.slice(0, 8).map((item) => (
                  <tr key={item.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--dl-border)' }}>
                    <td className="py-2 pr-3 font-mono-num">{formatResistance(item.targetOhms)}</td>
                    <td className="py-2 pr-3 font-mono-num font-medium">{item.expression}</td>
                    <td className="py-2 pr-3 font-mono-num">{formatResistance(item.equivalentOhms)}</td>
                    <td className="py-2 pr-3 font-mono-num">{formatSignedPercent(item.errorPercent, 3)}</td>
                    <td className="py-2 pr-3">
                      <Badge tone="accent">{item.topology}</Badge>
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => deleteSavedOptimization(item.id)}
                        className="p-1 rounded hover:opacity-80"
                        style={{ color: 'var(--dl-danger)' }}
                        aria-label={t.common.remove}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
