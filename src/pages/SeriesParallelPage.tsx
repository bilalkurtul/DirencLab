import React, { useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, FileText, FolderPlus, Plus, Trash2 } from 'lucide-react';
import {
  type CircuitNode,
  evaluateCircuit,
  formatCircuitExpression,
  validateCircuit,
} from '../core/circuit';
import {
  downloadCsv,
  downloadPrintableReport,
  downloadSvgAsPng,
  downloadSvgElement,
  rowsToCsv,
} from '../core/export';
import {
  formatCurrent,
  formatPower,
  formatResistance,
  formatResistanceCompact,
  formatVoltage,
  parseResistance,
} from '../core/units';
import { SchematicSvg } from '../components/SchematicSvg';
import { AlertBox, Badge, FieldLabel, MetricTile, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';

let idCounter = 100;
const nextId = (prefix: string) => `${prefix}_${++idCounter}`;

const PRESET_SERIES: CircuitNode = {
  type: 'series',
  id: 'root_s',
  children: [
    { type: 'resistor', id: 'r1', label: 'R1', ohms: 1000 },
    { type: 'resistor', id: 'r2', label: 'R2', ohms: 2200 },
    { type: 'resistor', id: 'r3', label: 'R3', ohms: 4700 },
  ],
};

const PRESET_PARALLEL: CircuitNode = {
  type: 'parallel',
  id: 'root_p',
  children: [
    { type: 'resistor', id: 'r1', label: 'R1', ohms: 1000 },
    { type: 'resistor', id: 'r2', label: 'R2', ohms: 2200 },
    { type: 'resistor', id: 'r3', label: 'R3', ohms: 4700 },
  ],
};

const PRESET_MIXED: CircuitNode = {
  type: 'series',
  id: 'root_m',
  children: [
    { type: 'resistor', id: 'r1', label: 'R1', ohms: 1000 },
    {
      type: 'parallel',
      id: 'g1',
      children: [
        { type: 'resistor', id: 'r2', label: 'R2', ohms: 2200 },
        { type: 'resistor', id: 'r3', label: 'R3', ohms: 3300 },
      ],
    },
    { type: 'resistor', id: 'r4', label: 'R4', ohms: 470 },
  ],
};

function relabelTree(node: CircuitNode): CircuitNode {
  let rIdx = 1;
  function walk(n: CircuitNode): CircuitNode {
    if (n.type === 'resistor') return { ...n, label: `R${rIdx++}` };
    return { ...n, children: n.children.map(walk) };
  }
  return walk(node);
}

function updateNode(
  root: CircuitNode,
  targetId: string,
  updater: (node: CircuitNode) => CircuitNode | null,
): CircuitNode | null {
  if (root.id === targetId) return updater(root);
  if (root.type === 'resistor') return root;
  const nextChildren = root.children
    .map((c) => updateNode(c, targetId, updater))
    .filter((c): c is CircuitNode => c !== null);
  return { ...root, children: nextChildren };
}

export const SeriesParallelPage: React.FC = () => {
  const { t } = useI18n();
  const svgRef = useRef<SVGSVGElement>(null);

  const [circuit, setCircuit] = useState<CircuitNode>(PRESET_MIXED);
  const [supplyVoltageStr, setSupplyVoltageStr] = useState('12');

  const supplyVoltage = Number(supplyVoltageStr.replace(',', '.'));
  const errors = useMemo(() => validateCircuit(circuit, supplyVoltage), [circuit, supplyVoltage]);
  const evaluation = useMemo(
    () => (errors.length === 0 ? evaluateCircuit(circuit, supplyVoltage) : null),
    [circuit, supplyVoltage, errors],
  );

  const evalMap = useMemo(() => {
    const map: Record<string, NonNullable<typeof evaluation>['resistors'][number]> = {};
    evaluation?.resistors.forEach((r) => {
      map[r.id] = r;
    });
    return map;
  }, [evaluation]);

  const mutate = (targetId: string, fn: (node: CircuitNode) => CircuitNode | null) => {
    setCircuit((prev) => {
      const updated = updateNode(prev, targetId, fn);
      return updated ? relabelTree(updated) : prev;
    });
  };

  const renderEditorNode = (node: CircuitNode, isRoot = false): React.ReactNode => {
    if (node.type === 'resistor') {
      return (
        <div
          key={node.id}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border"
          style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}
        >
          <span className="font-mono-num text-xs font-semibold w-8" style={{ color: 'var(--dl-accent)' }}>
            {node.label}
          </span>
          <input
            type="text"
            defaultValue={formatResistanceCompact(node.ohms)}
            key={`${node.id}-${node.ohms}`}
            onBlur={(e) => {
              const parsed = parseResistance(e.target.value);
              if (Number.isFinite(parsed)) {
                mutate(node.id, (n) => ({ ...n, ohms: parsed } as CircuitNode));
              } else {
                mutate(node.id, (n) => ({ ...n, ohms: Number.NaN } as CircuitNode));
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            }}
            className="dl-input px-2.5 py-1 text-xs font-mono-num w-28"
            aria-label={`${node.label} resistance`}
          />
          <span className="text-[11px] font-mono-num hidden sm:inline" style={{ color: 'var(--dl-ink-muted)' }}>
            {formatResistance(node.ohms)}
          </span>
          <button
            type="button"
            onClick={() => mutate(node.id, () => null)}
            className="ml-auto p-1 rounded hover:opacity-80"
            style={{ color: 'var(--dl-danger)' }}
            aria-label={t.common.remove}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      );
    }

    const isSeries = node.type === 'series';
    return (
      <div
        key={node.id}
        className="rounded-xl border p-3 space-y-2.5"
        style={{
          borderColor: isSeries ? 'var(--dl-border)' : 'var(--dl-accent)',
          backgroundColor: isRoot ? 'var(--dl-surface-alt)' : 'rgba(13, 148, 136, 0.04)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isSeries ? 'neutral' : 'accent'}>
            {isSeries ? t.seriesParallel.groupSeries : t.seriesParallel.groupParallel}
          </Badge>
          <button
            type="button"
            onClick={() =>
              mutate(node.id, (n) =>
                n.type === 'resistor'
                  ? n
                  : { ...n, type: n.type === 'series' ? 'parallel' : 'series' },
              )
            }
            className="text-[11px] underline cursor-pointer"
            style={{ color: 'var(--dl-ink-muted)' }}
          >
            {isSeries ? '→ Paralel' : '→ Seri'}
          </button>

          <div className="ml-auto flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                mutate(node.id, (n) =>
                  n.type === 'resistor'
                    ? n
                    : {
                        ...n,
                        children: [...n.children, { type: 'resistor', id: nextId('r'), label: 'R', ohms: 1000 }],
                      },
                )
              }
              className="dl-btn-secondary px-2 py-1 text-[11px] inline-flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              {t.seriesParallel.addResistor}
            </button>
            <button
              type="button"
              onClick={() =>
                mutate(node.id, (n) =>
                  n.type === 'resistor'
                    ? n
                    : {
                        ...n,
                        children: [
                          ...n.children,
                          {
                            type: n.type === 'series' ? 'parallel' : 'series',
                            id: nextId('g'),
                            children: [
                              { type: 'resistor', id: nextId('r'), label: 'R', ohms: 1000 },
                              { type: 'resistor', id: nextId('r'), label: 'R', ohms: 1000 },
                            ],
                          },
                        ],
                      },
                )
              }
              className="dl-btn-secondary px-2 py-1 text-[11px] inline-flex items-center gap-1"
            >
              <FolderPlus className="w-3 h-3" />
              {isSeries ? t.seriesParallel.addParallelGroup : t.seriesParallel.addSeriesGroup}
            </button>
            {!isRoot && (
              <button
                type="button"
                onClick={() => mutate(node.id, () => null)}
                className="p-1 rounded hover:opacity-80"
                style={{ color: 'var(--dl-danger)' }}
                aria-label={t.common.remove}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2 pl-2 border-l-2" style={{ borderColor: 'var(--dl-border)' }}>
          {node.children.length === 0 ? (
            <div className="text-xs italic" style={{ color: 'var(--dl-amber)' }}>
              {t.seriesParallel.emptyGroupWarn}
            </div>
          ) : (
            node.children.map((child) => renderEditorNode(child, false))
          )}
        </div>
      </div>
    );
  };

  const handleExportCsv = () => {
    if (!evaluation) return;
    const csv = rowsToCsv(
      ['label', 'ohms', 'voltage_v', 'current_a', 'power_w', 'power_share_pct'],
      evaluation.resistors.map((r) => [
        r.label,
        r.ohms,
        r.voltage.toFixed(6),
        r.current.toFixed(8),
        r.power.toFixed(8),
        r.powerSharePercent.toFixed(2),
      ]),
    );
    downloadCsv('direnclab-circuit.csv', csv);
  };

  const handleExportHtml = () => {
    if (!evaluation) return;
    const svgMarkup = svgRef.current?.outerHTML;
    downloadPrintableReport(
      'direnclab-circuit-report.html',
      t.seriesParallel.title,
      formatCircuitExpression(circuit, formatResistanceCompact),
      [
        {
          heading: 'Summary',
          keyValues: [
            { label: t.seriesParallel.equivResistance, value: formatResistance(evaluation.equivalentOhms) },
            { label: t.seriesParallel.supplyVoltage, value: formatVoltage(evaluation.supplyVoltage) },
            { label: t.seriesParallel.totalCurrent, value: formatCurrent(evaluation.totalCurrent) },
            { label: t.seriesParallel.totalPower, value: formatPower(evaluation.totalPower) },
          ],
        },
        {
          heading: t.seriesParallel.branchTable,
          table: {
            headers: ['Label', 'R', 'V', 'I', 'P', '%'],
            rows: evaluation.resistors.map((r) => [
              r.label,
              formatResistance(r.ohms),
              formatVoltage(r.voltage),
              formatCurrent(r.current),
              formatPower(r.power),
              `${r.powerSharePercent.toFixed(1)}%`,
            ]),
          },
        },
      ],
      svgMarkup,
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.seriesParallel.title}
        subtitle={t.seriesParallel.subtitle}
        actions={
          <>
            <button type="button" onClick={handleExportCsv} className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {t.common.exportCsv}
            </button>
            <button
              type="button"
              onClick={() => svgRef.current && downloadSvgElement(svgRef.current, 'direnclab-circuit.svg')}
              className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              {t.common.exportSvg}
            </button>
            <button
              type="button"
              onClick={() => svgRef.current && void downloadSvgAsPng(svgRef.current, 'direnclab-circuit.png')}
              className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              {t.common.exportPng}
            </button>
            <button type="button" onClick={handleExportHtml} className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              {t.common.exportHtml}
            </button>
          </>
        }
      />

      {/* Presets & Supply */}
      <div className="dl-card p-4 flex flex-wrap items-end gap-4 justify-between">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCircuit(relabelTree(PRESET_SERIES))} className="dl-btn-secondary px-3 py-1.5 text-xs">
            {t.seriesParallel.presetSeries}
          </button>
          <button type="button" onClick={() => setCircuit(relabelTree(PRESET_PARALLEL))} className="dl-btn-secondary px-3 py-1.5 text-xs">
            {t.seriesParallel.presetParallel}
          </button>
          <button type="button" onClick={() => setCircuit(relabelTree(PRESET_MIXED))} className="dl-btn-secondary px-3 py-1.5 text-xs">
            {t.seriesParallel.presetMixed}
          </button>
        </div>

        <div className="w-48">
          <FieldLabel htmlFor="sp-supply">{t.seriesParallel.supplyVoltage}</FieldLabel>
          <input
            id="sp-supply"
            type="text"
            value={supplyVoltageStr}
            onChange={(e) => setSupplyVoltageStr(e.target.value)}
            className="dl-input w-full px-3 py-1.5 text-sm font-mono-num"
          />
        </div>
      </div>

      {errors.length > 0 && (
        <AlertBox variant="danger">
          {errors.some((e) => e.code === 'EMPTY_GROUP') ? t.seriesParallel.emptyGroupWarn : t.seriesParallel.invalidWarn}
        </AlertBox>
      )}

      {evaluation?.shortCircuit && (
        <AlertBox variant="warning">{t.seriesParallel.shortCircuitWarn}</AlertBox>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricTile
          label={t.seriesParallel.equivResistance}
          value={evaluation ? formatResistance(evaluation.equivalentOhms) : '—'}
          tone="accent"
        />
        <MetricTile
          label={t.seriesParallel.totalCurrent}
          value={evaluation ? (evaluation.shortCircuit ? '∞' : formatCurrent(evaluation.totalCurrent)) : '—'}
        />
        <MetricTile
          label={t.seriesParallel.totalPower}
          value={evaluation ? (evaluation.shortCircuit ? '∞' : formatPower(evaluation.totalPower)) : '—'}
          tone="amber"
        />
        <MetricTile
          label={t.seriesParallel.expression}
          value={evaluation ? formatCircuitExpression(circuit, formatResistanceCompact) : '—'}
        />
      </div>

      {/* Schematic */}
      {evaluation && (
        <div className="dl-card p-5">
          <h2 className="text-sm font-semibold mb-3">{t.seriesParallel.schematic}</h2>
          <div className="rounded-xl p-3 overflow-x-auto" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
            <SchematicSvg
              ref={svgRef}
              node={circuit}
              evaluationMap={evalMap}
              supplyVoltage={evaluation.supplyVoltage}
            />
          </div>
        </div>
      )}

      {/* Interactive Circuit Tree */}
      <div className="dl-card p-5 space-y-3">
        <h2 className="text-sm font-semibold">{t.seriesParallel.groupSeries} / {t.seriesParallel.groupParallel}</h2>
        {renderEditorNode(circuit, true)}
      </div>

      {/* Branch Table */}
      {evaluation && (
        <div className="dl-card p-5 overflow-x-auto">
          <h2 className="text-sm font-semibold mb-3">{t.seriesParallel.branchTable}</h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b text-left" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-ink-muted)' }}>
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">{t.common.resistance}</th>
                <th className="py-2 pr-3">{t.common.voltage}</th>
                <th className="py-2 pr-3">{t.common.current}</th>
                <th className="py-2 pr-3">{t.common.power}</th>
                <th className="py-2">{t.seriesParallel.powerShare}</th>
              </tr>
            </thead>
            <tbody>
              {evaluation.resistors.map((r) => (
                <tr key={r.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--dl-border)' }}>
                  <td className="py-2 pr-3 font-mono-num font-semibold" style={{ color: 'var(--dl-accent)' }}>
                    {r.label}
                  </td>
                  <td className="py-2 pr-3 font-mono-num">{formatResistance(r.ohms)}</td>
                  <td className="py-2 pr-3 font-mono-num">{formatVoltage(r.voltage)}</td>
                  <td className="py-2 pr-3 font-mono-num">{formatCurrent(r.current)}</td>
                  <td className="py-2 pr-3 font-mono-num">{formatPower(r.power)}</td>
                  <td className="py-2 font-mono-num">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(100, r.powerSharePercent)}%`, backgroundColor: 'var(--dl-accent)' }}
                        />
                      </div>
                      <span>{r.powerSharePercent.toFixed(1)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
