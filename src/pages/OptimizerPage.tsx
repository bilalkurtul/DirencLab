import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Boxes,
  Download,
  FileSpreadsheet,
  FileText,
  Play,
} from 'lucide-react';
import {
  type AllowedTopology,
  type OptimizerResult,
  optimizeResistors,
} from '../core/optimizer';
import {
  downloadCsv,
  downloadPrintableReport,
  downloadSvgAsPng,
  downloadSvgElement,
  rowsToCsv,
} from '../core/export';
import { formatResistance, formatSignedPercent, parseResistance } from '../core/units';
import { SchematicSvg } from '../components/SchematicSvg';
import { AlertBox, Badge, FieldLabel, MetricTile, PageHeader } from '../components/ui';
import { type RouteId } from '../components/Layout';
import { useI18n } from '../i18n';
import { useAppState } from '../storage/state';

export const OptimizerPage: React.FC<{ onNavigate: (route: RouteId) => void }> = ({ onNavigate }) => {
  const { t } = useI18n();
  const { stock, settings, saveOptimization } = useAppState();
  const svgRef = useRef<SVGSVGElement>(null);

  const [targetInput, setTargetInput] = useState('3.5k');
  const [maxComponents, setMaxComponents] = useState(3);
  const [maxErrorPercent, setMaxErrorPercent] = useState(2);
  const [allowed, setAllowed] = useState<AllowedTopology[]>(['series', 'parallel', 'mixed']);
  const [voltageInput, setVoltageInput] = useState('');
  const [powerReserve, setPowerReserve] = useState(settings.defaultPowerReservePercent);

  const [result, setResult] = useState<OptimizerResult | null>(() =>
    optimizeResistors({
      targetOhms: 3500,
      inventory: stock.map((s) => ({
        id: s.id,
        ohms: s.ohms,
        quantity: s.quantity,
        powerWatts: s.powerWatts,
        tolerancePercent: s.tolerancePercent,
      })),
      maxComponents: 3,
      maxErrorPercent: 2,
      allowedTopologies: ['series', 'parallel', 'mixed'],
      maxResults: 20,
      powerReservePercent: settings.defaultPowerReservePercent,
    }),
  );
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [savedToast, setSavedToast] = useState(false);

  const parsedTarget = useMemo(() => parseResistance(targetInput), [targetInput]);
  const totalPieces = useMemo(() => stock.reduce((acc, s) => acc + s.quantity, 0), [stock]);

  const toggleTopology = (topo: AllowedTopology) => {
    setAllowed((prev) =>
      prev.includes(topo)
        ? prev.length > 1
          ? prev.filter((x) => x !== topo)
          : prev
        : [...prev, topo],
    );
  };

  const runSearch = () => {
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) return;
    const v = voltageInput.trim() ? Number(voltageInput.replace(',', '.')) : undefined;
    const out = optimizeResistors({
      targetOhms: parsedTarget,
      inventory: stock.map((s) => ({
        id: s.id,
        ohms: s.ohms,
        quantity: s.quantity,
        powerWatts: s.powerWatts,
        tolerancePercent: s.tolerancePercent,
      })),
      maxComponents,
      maxErrorPercent,
      allowedTopologies: allowed,
      maxResults: 25,
      appliedVoltage: v !== undefined && Number.isFinite(v) && v > 0 ? v : undefined,
      powerReservePercent: powerReserve,
    });
    setResult(out);
    setSelectedIdx(0);
  };

  const selected = result?.solutions[selectedIdx] ?? null;

  const handleSave = () => {
    if (!selected || !Number.isFinite(parsedTarget)) return;
    saveOptimization({
      targetOhms: parsedTarget,
      expression: selected.expression,
      equivalentOhms: selected.equivalentOhms,
      errorPercent: selected.errorPercent,
      componentCount: selected.componentCount,
      topology: t.optimizer.topoLabels[selected.topology],
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleExportCsv = () => {
    if (!result) return;
    const csv = rowsToCsv(
      ['rank', 'expression', 'topology', 'equivalent_ohms', 'error_percent', 'components', 'power_ok'],
      result.solutions.map((s, i) => [
        i + 1,
        s.expression,
        s.topology,
        s.equivalentOhms.toFixed(4),
        s.errorPercent.toFixed(4),
        s.componentCount,
        s.powerSuitable ? 'yes' : 'no',
      ]),
    );
    downloadCsv('direnclab-optimization.csv', csv);
  };

  const handleExportHtml = () => {
    if (!selected || !result) return;
    downloadPrintableReport(
      'direnclab-optimization-report.html',
      t.optimizer.title,
      `${t.optimizer.targetOhms}: ${formatResistance(parsedTarget)}`,
      [
        {
          heading: 'Selected Solution',
          keyValues: [
            { label: t.optimizer.colExpr, value: selected.expression },
            { label: t.optimizer.colEquiv, value: formatResistance(selected.equivalentOhms) },
            { label: t.optimizer.colError, value: formatSignedPercent(selected.errorPercent, 3) },
            { label: t.optimizer.colCount, value: String(selected.componentCount) },
          ],
          note: result.exhaustive ? t.optimizer.exhaustiveYes : t.optimizer.exhaustiveNo,
        },
        {
          heading: t.optimizer.usedStock,
          table: {
            headers: [t.common.resistance, t.common.quantity, t.optimizer.stockAvail],
            rows: selected.usedComponents.map((u) => [
              formatResistance(u.ohms),
              u.count,
              u.available,
            ]),
          },
        },
      ],
      svgRef.current?.outerHTML,
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.optimizer.title}
        subtitle={t.optimizer.subtitle}
        actions={
          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Boxes className="w-3.5 h-3.5" />
            {`${t.optimizer.manageStock} (${stock.length} · ${totalPieces})`}
          </button>
        }
      />

      {/* Search Form */}
      <div className="dl-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <FieldLabel htmlFor="opt-target">{t.optimizer.targetOhms}</FieldLabel>
            <input
              id="opt-target"
              type="text"
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              className="dl-input w-full px-3 py-2 text-sm font-mono-num"
              placeholder="3.5k"
            />
          </div>

          <div>
            <FieldLabel htmlFor="opt-max-count">{t.optimizer.maxComponents}</FieldLabel>
            <select
              id="opt-max-count"
              value={maxComponents}
              onChange={(e) => setMaxComponents(Number(e.target.value))}
              className="dl-input w-full px-3 py-2 text-sm font-mono-num"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel htmlFor="opt-max-err">{t.optimizer.maxError}</FieldLabel>
            <input
              id="opt-max-err"
              type="number"
              min="0.01"
              max="50"
              step="0.1"
              value={maxErrorPercent}
              onChange={(e) => setMaxErrorPercent(Number(e.target.value))}
              className="dl-input w-full px-3 py-2 text-sm font-mono-num"
            />
          </div>

          <div>
            <FieldLabel htmlFor="opt-voltage">{t.optimizer.appliedVoltage}</FieldLabel>
            <input
              id="opt-voltage"
              type="text"
              value={voltageInput}
              onChange={(e) => setVoltageInput(e.target.value)}
              className="dl-input w-full px-3 py-2 text-sm font-mono-num"
              placeholder="5 / 12"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
          <div>
            <div className="text-xs font-medium mb-1.5" style={{ color: 'var(--dl-ink-muted)' }}>
              {t.optimizer.allowedTopologies}
            </div>
            <div className="flex flex-wrap gap-2">
              {(['series', 'parallel', 'mixed'] as AllowedTopology[]).map((topo) => {
                const active = allowed.includes(topo);
                const label =
                  topo === 'series'
                    ? t.optimizer.topoSeries
                    : topo === 'parallel'
                      ? t.optimizer.topoParallel
                      : t.optimizer.topoMixed;
                return (
                  <button
                    key={topo}
                    type="button"
                    onClick={() => toggleTopology(topo)}
                    className="px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--dl-accent-soft)' : 'var(--dl-surface)',
                      borderColor: active ? 'var(--dl-accent)' : 'var(--dl-border)',
                      color: active ? 'var(--dl-accent)' : 'var(--dl-ink-muted)',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-end gap-3">
            <div className="w-32">
              <FieldLabel htmlFor="opt-reserve">{t.optimizer.powerReserve}</FieldLabel>
              <input
                id="opt-reserve"
                type="number"
                min="0"
                max="90"
                value={powerReserve}
                onChange={(e) => setPowerReserve(Number(e.target.value))}
                className="dl-input w-full px-2.5 py-2 text-sm font-mono-num"
              />
            </div>

            <button
              type="button"
              onClick={runSearch}
              disabled={!Number.isFinite(parsedTarget) || parsedTarget <= 0}
              className="dl-btn-primary px-5 py-2 text-sm inline-flex items-center gap-2 disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              {t.optimizer.run}
            </button>
          </div>
        </div>
      </div>

      {/* Exhaustiveness Notice */}
      {result && (
        <AlertBox
          variant={result.exhaustive ? 'success' : 'warning'}
          title={
            result.exhaustive
              ? t.optimizer.stopReason.complete
              : t.optimizer.stopReason[result.stopReason]
          }
        >
          {result.exhaustive ? t.optimizer.exhaustiveYes : t.optimizer.exhaustiveNo}
        </AlertBox>
      )}

      {/* Search Stats */}
      {result && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <MetricTile label={t.optimizer.statsEvaluated} value={result.stats.evaluatedCombinations.toLocaleString()} />
          <MetricTile label={t.optimizer.statsUnique} value={result.stats.uniqueStatesKept.toLocaleString()} />
          <MetricTile label={t.optimizer.statsPruned} value={result.stats.prunedCount.toLocaleString()} />
          <MetricTile label={t.optimizer.statsElapsed} value={`${result.stats.elapsedMs.toFixed(1)} ms`} tone="accent" />
        </div>
      )}

      {/* Results & Schematic */}
      {result && result.solutions.length === 0 ? (
        <div className="dl-card p-8 text-center text-sm" style={{ color: 'var(--dl-ink-muted)' }}>
          {t.optimizer.noSolutions}
        </div>
      ) : (
        result && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Ranked Table */}
            <div className="xl:col-span-7 dl-card p-5 space-y-3 overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs" style={{ color: 'var(--dl-ink-muted)' }}>
                  {t.optimizer.scoringNote}
                </span>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="dl-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  {t.common.exportCsv}
                </button>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-left" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-ink-muted)' }}>
                    <th className="py-2 pr-2">{t.optimizer.colRank}</th>
                    <th className="py-2 pr-3">{t.optimizer.colExpr}</th>
                    <th className="py-2 pr-3">{t.optimizer.colEquiv}</th>
                    <th className="py-2 pr-3">{t.optimizer.colError}</th>
                    <th className="py-2 pr-2">{t.optimizer.colCount}</th>
                    <th className="py-2 pr-2">{t.optimizer.colTopo}</th>
                    <th className="py-2">{t.optimizer.colPower}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.solutions.map((sol, idx) => {
                    const active = idx === selectedIdx;
                    return (
                      <tr
                        key={sol.id}
                        onClick={() => setSelectedIdx(idx)}
                        className="border-b last:border-b-0 cursor-pointer transition-colors"
                        style={{
                          borderColor: 'var(--dl-border)',
                          backgroundColor: active ? 'var(--dl-accent-soft)' : 'transparent',
                        }}
                      >
                        <td className="py-2.5 pr-2 font-mono-num">{idx + 1}</td>
                        <td className="py-2.5 pr-3 font-mono-num font-semibold">{sol.expression}</td>
                        <td className="py-2.5 pr-3 font-mono-num">{formatResistance(sol.equivalentOhms)}</td>
                        <td className="py-2.5 pr-3 font-mono-num" style={{ color: sol.absErrorPercent < 0.5 ? '#16a34a' : 'var(--dl-ink)' }}>
                          {formatSignedPercent(sol.errorPercent, 3)}
                        </td>
                        <td className="py-2.5 pr-2 font-mono-num">{sol.componentCount}</td>
                        <td className="py-2.5 pr-2">
                          <Badge tone={sol.topology === 'mixed' ? 'amber' : 'neutral'}>
                            {t.optimizer.topoLabels[sol.topology]}
                          </Badge>
                        </td>
                        <td className="py-2.5">
                          <Badge tone={sol.powerSuitable ? 'success' : 'danger'}>
                            {sol.powerSuitable ? t.optimizer.powerOk : t.optimizer.powerHigh}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Selected Schematic & Breakdown */}
            {selected && (
              <div className="xl:col-span-5 dl-card p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">{t.optimizer.selectedSchematic}</h2>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="dl-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {savedToast ? t.common.saved : t.optimizer.saveResult}
                  </button>
                </div>

                <div className="rounded-xl p-3 overflow-x-auto" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                  <SchematicSvg ref={svgRef} node={selected.node} />
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                    <div style={{ color: 'var(--dl-ink-muted)' }}>{t.optimizer.colEquiv}</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5">{formatResistance(selected.equivalentOhms)}</div>
                  </div>
                  <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                    <div style={{ color: 'var(--dl-ink-muted)' }}>{t.optimizer.colError}</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5" style={{ color: 'var(--dl-accent)' }}>
                      {formatSignedPercent(selected.errorPercent, 3)}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold mb-2">{t.optimizer.usedStock}</div>
                  <div className="space-y-1.5">
                    {selected.usedComponents.map((u) => (
                      <div
                        key={u.ohms}
                        className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs border"
                        style={{ borderColor: 'var(--dl-border)' }}
                      >
                        <span className="font-mono-num font-semibold">{formatResistance(u.ohms)}</span>
                        <span className="font-mono-num" style={{ color: 'var(--dl-ink-muted)' }}>
                          {`${u.count}× (${u.available} ${t.optimizer.stockAvail})`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => svgRef.current && downloadSvgElement(svgRef.current, 'direnclab-optimized.svg')}
                    className="dl-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t.common.exportSvg}
                  </button>
                  <button
                    type="button"
                    onClick={() => svgRef.current && void downloadSvgAsPng(svgRef.current, 'direnclab-optimized.png')}
                    className="dl-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t.common.exportPng}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportHtml}
                    className="dl-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {t.common.exportHtml}
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};
