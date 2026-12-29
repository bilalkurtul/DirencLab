import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import {
  type MonteCarloDistribution,
  type MonteCarloResult,
  analyzeToleranceAndPower,
  runMonteCarloSimulation,
} from '../core/tolerance';
import { formatCurrent, formatPower, formatResistance, parseResistance } from '../core/units';
import { AlertBox, FieldLabel, MetricTile, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';
import { useAppState } from '../storage/state';

export const TolerancePage: React.FC = () => {
  const { t } = useI18n();
  const { settings } = useAppState();

  const [nominalStr, setNominalStr] = useState('100');
  const [tolPct, setTolPct] = useState(5);
  const [voltageStr, setVoltageStr] = useState('5');
  const [vTolPct, setVTolPct] = useState(2);
  const [ratedPower, setRatedPower] = useState(0.5);
  const [reservePct, setReservePct] = useState(settings.defaultPowerReservePercent);

  const [samples, setSamples] = useState(5000);
  const [distribution, setDistribution] = useState<MonteCarloDistribution>('normal');
  const [mcResult, setMcResult] = useState<MonteCarloResult | null>(null);

  const nominalOhms = parseResistance(nominalStr);
  const voltage = Number(voltageStr.replace(',', '.'));

  const analysis = useMemo(
    () =>
      analyzeToleranceAndPower({
        nominalOhms,
        tolerancePercent: tolPct,
        appliedVoltage: voltage,
        ratedPowerWatts: ratedPower,
        powerReservePercent: reservePct,
        voltageTolerancePercent: vTolPct,
      }),
    [nominalOhms, tolPct, voltage, ratedPower, reservePct, vTolPct],
  );

  const runMc = () => {
    const out = runMonteCarloSimulation({
      nominalOhms,
      tolerancePercent: tolPct,
      appliedVoltage: voltage,
      samples,
      distribution,
      bins: 20,
      seed: Math.floor(Date.now() & 0xfffffff),
    });
    setMcResult(out);
  };

  const maxBinCount = mcResult ? Math.max(...mcResult.histogram.map((b) => b.count), 1) : 1;

  return (
    <div className="space-y-6">
      <PageHeader title={t.tolerance.title} subtitle={t.tolerance.subtitle} />

      <div className="dl-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <FieldLabel htmlFor="tol-r">{t.tolerance.nominalR}</FieldLabel>
          <input id="tol-r" type="text" value={nominalStr} onChange={(e) => setNominalStr(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
        </div>
        <div>
          <FieldLabel htmlFor="tol-pct">{t.tolerance.tolPct}</FieldLabel>
          <input id="tol-pct" type="number" min="0" max="50" step="0.1" value={tolPct} onChange={(e) => setTolPct(Number(e.target.value))} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
        </div>
        <div>
          <FieldLabel htmlFor="tol-v">{t.tolerance.voltage}</FieldLabel>
          <input id="tol-v" type="text" value={voltageStr} onChange={(e) => setVoltageStr(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
        </div>
        <div>
          <FieldLabel htmlFor="tol-vtol">{t.tolerance.vTolPct}</FieldLabel>
          <input id="tol-vtol" type="number" min="0" max="30" step="0.5" value={vTolPct} onChange={(e) => setVTolPct(Number(e.target.value))} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
        </div>
        <div>
          <FieldLabel htmlFor="tol-prated">{t.tolerance.ratedPower}</FieldLabel>
          <select id="tol-prated" value={ratedPower} onChange={(e) => setRatedPower(Number(e.target.value))} className="dl-input w-full px-3 py-2 text-sm font-mono-num">
            {[0.0625, 0.1, 0.125, 0.25, 0.5, 1, 2, 3, 5, 10].map((w) => (
              <option key={w} value={w}>{`${w} W`}</option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel htmlFor="tol-reserve">{t.tolerance.reservePct}</FieldLabel>
          <input id="tol-reserve" type="number" min="0" max="90" value={reservePct} onChange={(e) => setReservePct(Number(e.target.value))} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
        </div>
      </div>

      {analysis && (
        <>
          <AlertBox
            variant={
              !analysis.withinRatedWorstCase
                ? 'danger'
                : !analysis.withinReserveWorstCase
                  ? 'warning'
                  : 'success'
            }
          >
            {!analysis.withinRatedWorstCase
              ? t.tolerance.statusDanger
              : !analysis.withinReserveWorstCase
                ? t.tolerance.statusWarnNominal
                : t.tolerance.statusOk}
          </AlertBox>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <MetricTile label={t.tolerance.minR} value={formatResistance(analysis.minOhms)} />
            <MetricTile label={t.tolerance.maxR} value={formatResistance(analysis.maxOhms)} />
            <MetricTile
              label={t.tolerance.worstPower}
              value={formatPower(analysis.maxPower)}
              sub={`${analysis.utilizationPercentWorstCase.toFixed(1)}% / ${formatPower(ratedPower)}`}
              tone={analysis.withinReserveWorstCase ? 'accent' : analysis.withinRatedWorstCase ? 'amber' : 'danger'}
            />
            <MetricTile label={t.tolerance.allowedPower} value={formatPower(analysis.allowedPowerWatts)} />
          </div>

          <div className="dl-card p-5">
            <div className="text-xs font-medium mb-2" style={{ color: 'var(--dl-ink-muted)' }}>
              {t.tolerance.currentRange}
            </div>
            <div className="font-mono-num text-sm font-semibold">
              {`${formatCurrent(analysis.minCurrent)}  ≤  ${formatCurrent(analysis.nominalCurrent)}  ≤  ${formatCurrent(analysis.maxCurrent)}`}
            </div>
            <div className="mt-3 h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
              <div
                className="h-full transition-all"
                style={{
                  width: `${Math.min(100, analysis.utilizationPercentWorstCase)}%`,
                  backgroundColor: !analysis.withinRatedWorstCase
                    ? 'var(--dl-danger)'
                    : !analysis.withinReserveWorstCase
                      ? 'var(--dl-amber)'
                      : 'var(--dl-accent)',
                }}
              />
            </div>
          </div>
        </>
      )}

      {/* Monte Carlo */}
      <div className="dl-card p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold">{t.tolerance.mcTitle}</h2>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-32">
              <FieldLabel htmlFor="mc-samples">{t.tolerance.mcSamples}</FieldLabel>
              <select id="mc-samples" value={samples} onChange={(e) => setSamples(Number(e.target.value))} className="dl-input w-full px-2.5 py-1.5 text-xs font-mono-num">
                {[1000, 5000, 10000, 25000].map((n) => (
                  <option key={n} value={n}>{n.toLocaleString()}</option>
                ))}
              </select>
            </div>
            <div className="w-44">
              <FieldLabel htmlFor="mc-dist">{t.tolerance.mcDist}</FieldLabel>
              <select id="mc-dist" value={distribution} onChange={(e) => setDistribution(e.target.value as MonteCarloDistribution)} className="dl-input w-full px-2.5 py-1.5 text-xs">
                <option value="uniform">{t.tolerance.distUniform}</option>
                <option value="normal">{t.tolerance.distNormal}</option>
                <option value="triangular">{t.tolerance.distTriangular}</option>
              </select>
            </div>
            <button type="button" onClick={runMc} disabled={!analysis} className="dl-btn-primary px-4 py-1.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-50">
              <Play className="w-3.5 h-3.5" />
              {t.tolerance.mcRun}
            </button>
          </div>
        </div>

        <AlertBox variant="info">{t.tolerance.mcDisclaimer}</AlertBox>

        {mcResult && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <MetricTile label={t.tolerance.mcMean} value={formatResistance(mcResult.meanOhms)} />
              <MetricTile label={t.tolerance.mcStdDev} value={formatResistance(mcResult.stdDevOhms)} />
              <MetricTile label={t.tolerance.mcP05} value={formatResistance(mcResult.p05Ohms)} />
              <MetricTile label={t.tolerance.mcP95} value={formatResistance(mcResult.p95Ohms)} />
              <MetricTile label={t.tolerance.mcP95Power} value={formatPower(mcResult.p95Power)} tone="amber" />
            </div>

            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
              <svg viewBox="0 0 600 160" className="w-full h-auto" role="img" aria-label="Monte Carlo histogram">
                {mcResult.histogram.map((bin, i) => {
                  const barW = 560 / mcResult.histogram.length;
                  const barH = (bin.count / maxBinCount) * 120;
                  const x = 20 + i * barW;
                  const y = 135 - barH;
                  return (
                    <rect
                      key={i}
                      x={x + 1}
                      y={y}
                      width={Math.max(2, barW - 2)}
                      height={barH}
                      rx="2"
                      fill="var(--dl-accent)"
                      opacity="0.82"
                    >
                      <title>{`${formatResistance(bin.from)} – ${formatResistance(bin.to)}: ${bin.count}`}</title>
                    </rect>
                  );
                })}
                <line x1="20" y1="135" x2="580" y2="135" stroke="var(--dl-border)" strokeWidth="1.5" />
                <text x="20" y="152" fontSize="10" fontFamily="JetBrains Mono, Consolas, monospace" fill="var(--dl-ink-muted)">
                  {formatResistance(mcResult.minOhms)}
                </text>
                <text x="300" y="152" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, Consolas, monospace" fill="var(--dl-ink-muted)">
                  {formatResistance(mcResult.meanOhms)}
                </text>
                <text x="580" y="152" textAnchor="end" fontSize="10" fontFamily="JetBrains Mono, Consolas, monospace" fill="var(--dl-ink-muted)">
                  {formatResistance(mcResult.maxOhms)}
                </text>
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
