import React, { useMemo, useState } from 'react';
import { E_SERIES_NAMES, type ESeriesName } from '../core/eSeries';
import { LED_PRESETS, type LedTopology, calculateLedResistor } from '../core/led';
import { encodeResistanceToBands } from '../core/colorCode';
import { formatCurrent, formatPower, formatResistance, formatVoltage } from '../core/units';
import { ResistorSvg } from '../components/ResistorSvg';
import { AlertBox, FieldLabel, MetricTile, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';
import { useAppState } from '../storage/state';

export const LedPage: React.FC = () => {
  const { lang, t } = useI18n();
  const { settings } = useAppState();

  const [vsStr, setVsStr] = useState(String(settings.defaultSupplyVoltage));
  const [vfStr, setVfStr] = useState('2.0');
  const [ifStr, setIfStr] = useState('20');
  const [count, setCount] = useState(1);
  const [topology, setTopology] = useState<LedTopology>('series');
  const [series, setSeries] = useState<ESeriesName>('E24');

  const vs = Number(vsStr.replace(',', '.'));
  const vf = Number(vfStr.replace(',', '.'));
  const ifMa = Number(ifStr.replace(',', '.'));

  const result = useMemo(
    () =>
      calculateLedResistor({
        supplyVoltage: vs,
        forwardVoltage: vf,
        targetCurrentMa: ifMa,
        ledCount: count,
        topology,
        series,
      }),
    [vs, vf, ifMa, count, topology, series],
  );

  const encoded = useMemo(
    () => (result.valid ? encodeResistanceToBands(result.recommendedOhms, 4, 5) : null),
    [result],
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t.led.title} subtitle={t.led.subtitle} />

      <div className="dl-card p-5 space-y-4">
        <div>
          <div className="text-xs font-medium mb-2" style={{ color: 'var(--dl-ink-muted)' }}>
            {t.led.preset}
          </div>
          <div className="flex flex-wrap gap-2">
            {LED_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setVfStr(String(p.typicalVf));
                  setIfStr(String(p.typicalIfMa));
                }}
                className="dl-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-2"
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.colorHex }} />
                {lang === 'tr' ? p.labelTr : p.labelEn}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <FieldLabel htmlFor="led-vs">{t.led.vs}</FieldLabel>
            <input id="led-vs" type="text" value={vsStr} onChange={(e) => setVsStr(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <FieldLabel htmlFor="led-vf">{t.led.vf}</FieldLabel>
            <input id="led-vf" type="text" value={vfStr} onChange={(e) => setVfStr(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <FieldLabel htmlFor="led-if">{t.led.ifMa}</FieldLabel>
            <input id="led-if" type="text" value={ifStr} onChange={(e) => setIfStr(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <FieldLabel htmlFor="led-count">{t.led.count}</FieldLabel>
            <input id="led-count" type="number" min="1" max="50" value={count} onChange={(e) => setCount(Math.max(1, Number(e.target.value)))} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <FieldLabel htmlFor="led-topo">{t.led.topology}</FieldLabel>
            <select id="led-topo" value={topology} onChange={(e) => setTopology(e.target.value as LedTopology)} className="dl-input w-full px-3 py-2 text-sm">
              <option value="series">{t.led.series}</option>
              <option value="parallel">{t.led.parallel}</option>
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="led-series">{t.led.eSeries}</FieldLabel>
            <select id="led-series" value={series} onChange={(e) => setSeries(e.target.value as ESeriesName)} className="dl-input w-full px-3 py-2 text-sm font-mono-num">
              {E_SERIES_NAMES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {!result.valid && (
        <AlertBox variant="danger">
          {result.errorCode === 'INSUFFICIENT_SUPPLY_VOLTAGE' ? t.led.insufficientVs : t.common.invalidValue}
        </AlertBox>
      )}

      {result.parallelMismatchWarning && (
        <AlertBox variant="warning">{t.led.parallelWarn}</AlertBox>
      )}

      {result.valid && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <MetricTile label={t.led.idealR} value={formatResistance(result.idealOhms)} />
            <MetricTile label={t.led.recommendedR} value={formatResistance(result.recommendedOhms)} tone="accent" />
            <MetricTile label={t.led.actualIf} value={formatCurrent(result.actualCurrentMa / 1000)} />
            <MetricTile label={t.led.resistorPower} value={formatPower(result.actualResistorPowerWatts)} sub={`${t.led.minRating}: ${formatPower(result.recommendedStandardRatingWatts)}`} tone="amber" />
          </div>

          <div className="dl-card p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7">
              {encoded && <ResistorSvg bandCount={4} bands={encoded.bands} compact />}
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                <div style={{ color: 'var(--dl-ink-muted)' }}>VR</div>
                <div className="font-mono-num font-bold mt-0.5">{formatVoltage(result.voltageDropOnResistor)}</div>
              </div>
              <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                <div style={{ color: 'var(--dl-ink-muted)' }}>{t.led.efficiency}</div>
                <div className="font-mono-num font-bold mt-0.5">{`${result.efficiencyPercent.toFixed(1)}%`}</div>
              </div>
              <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                <div style={{ color: 'var(--dl-ink-muted)' }}>P(LED)</div>
                <div className="font-mono-num font-bold mt-0.5">{formatPower(result.actualLedPowerWatts)}</div>
              </div>
              <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                <div style={{ color: 'var(--dl-ink-muted)' }}>P(Toplam)</div>
                <div className="font-mono-num font-bold mt-0.5">{formatPower(result.totalPowerWatts)}</div>
              </div>
            </div>
          </div>
        </>
      )}

      <AlertBox variant="info">{t.led.vfNote}</AlertBox>
    </div>
  );
};
