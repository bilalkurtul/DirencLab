import React, { useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { E_SERIES_NAMES, type ESeriesName } from '../core/eSeries';
import { designVoltageDivider } from '../core/voltageDivider';
import { downloadCsv, downloadSvgAsPng, downloadSvgElement, rowsToCsv } from '../core/export';
import {
  formatCurrent,
  formatPower,
  formatResistance,
  formatSignedPercent,
  formatVoltage,
  parseResistance,
} from '../core/units';
import { VoltageDividerSvg } from '../components/SchematicSvg';
import { AlertBox, FieldLabel, MetricTile, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';
import { useAppState } from '../storage/state';

export const VoltageDividerPage: React.FC = () => {
  const { t } = useI18n();
  const { settings } = useAppState();
  const svgRef = useRef<SVGSVGElement>(null);

  const [vinStr, setVinStr] = useState('5');
  const [voutStr, setVoutStr] = useState('3.3');
  const [loadStr, setLoadStr] = useState('');
  const [series, setSeries] = useState<ESeriesName>(settings.defaultSeries);
  const [tolerancePct, setTolerancePct] = useState(settings.defaultTolerancePercent);
  const [minRStr, setMinRStr] = useState('1k');
  const [maxRStr, setMaxRStr] = useState('100k');
  const [selectedIdx, setSelectedIdx] = useState(0);

  const vin = Number(vinStr.replace(',', '.'));
  const targetVout = Number(voutStr.replace(',', '.'));
  const loadOhms = loadStr.trim() ? parseResistance(loadStr) : undefined;
  const minOhms = parseResistance(minRStr);
  const maxOhms = parseResistance(maxRStr);

  const validRange = Number.isFinite(vin) && Number.isFinite(targetVout) && vin > 0 && targetVout > 0 && targetVout < vin;

  const solutions = useMemo(() => {
    if (!validRange || !Number.isFinite(minOhms) || !Number.isFinite(maxOhms) || minOhms <= 0) return [];
    return designVoltageDivider({
      vin,
      targetVout,
      series,
      tolerancePercent: tolerancePct,
      loadOhms: loadOhms !== undefined && Number.isFinite(loadOhms) && loadOhms > 0 ? loadOhms : undefined,
      minOhms,
      maxOhms,
      maxResults: 15,
    });
  }, [validRange, vin, targetVout, series, tolerancePct, loadOhms, minOhms, maxOhms]);

  const selected = solutions[Math.min(selectedIdx, Math.max(0, solutions.length - 1))] ?? null;

  const handleExportCsv = () => {
    const csv = rowsToCsv(
      ['r1_ohms', 'r2_ohms', 'vout_unloaded', 'vout_loaded', 'error_pct', 'iq_a', 'total_power_w', 'zout_ohms'],
      solutions.map((s) => [
        s.r1Ohms,
        s.r2Ohms,
        s.actualVoutUnloaded.toFixed(5),
        s.actualVoutLoaded.toFixed(5),
        s.errorPercent.toFixed(4),
        s.quiescentCurrent.toFixed(7),
        s.totalPower.toFixed(7),
        s.outputImpedance.toFixed(2),
      ]),
    );
    downloadCsv('direnclab-voltage-divider.csv', csv);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.voltageDivider.title}
        subtitle={t.voltageDivider.subtitle}
        actions={
          <button type="button" onClick={handleExportCsv} className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {t.common.exportCsv}
          </button>
        }
      />

      <div className="dl-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <FieldLabel htmlFor="vd-vin">{t.voltageDivider.vin}</FieldLabel>
          <input id="vd-vin" type="text" value={vinStr} onChange={(e) => setVinStr(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
        </div>
        <div>
          <FieldLabel htmlFor="vd-vout">{t.voltageDivider.vout}</FieldLabel>
          <input id="vd-vout" type="text" value={voutStr} onChange={(e) => setVoutStr(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
        </div>
        <div>
          <FieldLabel htmlFor="vd-load">{t.voltageDivider.load}</FieldLabel>
          <input id="vd-load" type="text" value={loadStr} onChange={(e) => setLoadStr(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" placeholder="örn. 100k" />
        </div>
        <div>
          <FieldLabel htmlFor="vd-series">{t.voltageDivider.series}</FieldLabel>
          <select id="vd-series" value={series} onChange={(e) => setSeries(e.target.value as ESeriesName)} className="dl-input w-full px-3 py-2 text-sm font-mono-num">
            {E_SERIES_NAMES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel htmlFor="vd-tol">{t.voltageDivider.tolerance}</FieldLabel>
          <input id="vd-tol" type="number" min="0" max="20" step="0.1" value={tolerancePct} onChange={(e) => setTolerancePct(Number(e.target.value))} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
        </div>
        <div>
          <FieldLabel htmlFor="vd-min">{t.voltageDivider.minR}</FieldLabel>
          <input id="vd-min" type="text" value={minRStr} onChange={(e) => setMinRStr(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
        </div>
        <div>
          <FieldLabel htmlFor="vd-max">{t.voltageDivider.maxR}</FieldLabel>
          <input id="vd-max" type="text" value={maxRStr} onChange={(e) => setMaxRStr(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
        </div>
      </div>

      {!validRange && <AlertBox variant="danger">{t.voltageDivider.invalidRange}</AlertBox>}

      {selected && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <MetricTile label={t.voltageDivider.actualLoaded} value={formatVoltage(selected.actualVoutLoaded, 4)} sub={formatSignedPercent(selected.errorPercent, 3)} tone="accent" />
            <MetricTile label={t.voltageDivider.quiescent} value={formatCurrent(selected.quiescentCurrent)} />
            <MetricTile label={t.voltageDivider.totalPower} value={formatPower(selected.totalPower)} tone="amber" />
            <MetricTile label={t.voltageDivider.zout} value={formatResistance(selected.outputImpedance)} />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 dl-card p-5 overflow-x-auto">
              <h2 className="text-sm font-semibold mb-3">{t.voltageDivider.results}</h2>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-left" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-ink-muted)' }}>
                    <th className="py-2 pr-3">R1</th>
                    <th className="py-2 pr-3">R2</th>
                    <th className="py-2 pr-3">{t.voltageDivider.actualLoaded}</th>
                    <th className="py-2 pr-3">{t.common.error}</th>
                    <th className="py-2 pr-3">{t.voltageDivider.quiescent}</th>
                    <th className="py-2">{t.voltageDivider.zout}</th>
                  </tr>
                </thead>
                <tbody>
                  {solutions.map((s, idx) => (
                    <tr
                      key={`${s.r1Ohms}-${s.r2Ohms}`}
                      onClick={() => setSelectedIdx(idx)}
                      className="border-b last:border-b-0 cursor-pointer"
                      style={{
                        borderColor: 'var(--dl-border)',
                        backgroundColor: idx === selectedIdx ? 'var(--dl-accent-soft)' : 'transparent',
                      }}
                    >
                      <td className="py-2 pr-3 font-mono-num font-semibold">{formatResistance(s.r1Ohms)}</td>
                      <td className="py-2 pr-3 font-mono-num font-semibold">{formatResistance(s.r2Ohms)}</td>
                      <td className="py-2 pr-3 font-mono-num">{formatVoltage(s.actualVoutLoaded, 4)}</td>
                      <td className="py-2 pr-3 font-mono-num">{formatSignedPercent(s.errorPercent, 3)}</td>
                      <td className="py-2 pr-3 font-mono-num">{formatCurrent(s.quiescentCurrent)}</td>
                      <td className="py-2 font-mono-num">{formatResistance(s.outputImpedance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="xl:col-span-5 dl-card p-5 space-y-4">
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                <VoltageDividerSvg
                  ref={svgRef}
                  vin={vin}
                  r1Ohms={selected.r1Ohms}
                  r2Ohms={selected.r2Ohms}
                  vout={selected.actualVoutLoaded}
                  loadOhms={loadOhms !== undefined && Number.isFinite(loadOhms) && loadOhms > 0 ? loadOhms : undefined}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                  <div style={{ color: 'var(--dl-ink-muted)' }}>{t.voltageDivider.actualUnloaded}</div>
                  <div className="font-mono-num font-semibold mt-0.5">{formatVoltage(selected.actualVoutUnloaded, 4)}</div>
                </div>
                <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                  <div style={{ color: 'var(--dl-ink-muted)' }}>{t.voltageDivider.loadDrop}</div>
                  <div className="font-mono-num font-semibold mt-0.5">{`${selected.loadDropPercent.toFixed(2)}%`}</div>
                </div>
                <div className="col-span-2 p-2.5 rounded-lg" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                  <div style={{ color: 'var(--dl-ink-muted)' }}>{`${t.voltageDivider.worstCase} (±${tolerancePct}%)`}</div>
                  <div className="font-mono-num font-semibold mt-0.5">
                    {`${formatVoltage(selected.minVoutWorstCase, 4)} – ${formatVoltage(selected.maxVoutWorstCase, 4)}`}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => svgRef.current && downloadSvgElement(svgRef.current, 'direnclab-divider.svg')} className="dl-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" />
                  {t.common.exportSvg}
                </button>
                <button type="button" onClick={() => svgRef.current && void downloadSvgAsPng(svgRef.current, 'direnclab-divider.png')} className="dl-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" />
                  {t.common.exportPng}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <AlertBox variant="warning" title={t.voltageDivider.caveatTitle}>
        {t.voltageDivider.caveatBody}
      </AlertBox>
    </div>
  );
};
