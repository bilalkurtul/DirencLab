import React, { useMemo, useState } from 'react';
import {
  E_SERIES,
  E_SERIES_NAMES,
  type ESeriesName,
  findNearestAcrossAllSeries,
} from '../core/eSeries';
import { formatResistance, formatSignedPercent, parseResistance } from '../core/units';
import { Badge, FieldLabel, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';

const DECADES = [
  { label: '1 Ω', mult: 1 },
  { label: '10 Ω', mult: 10 },
  { label: '100 Ω', mult: 100 },
  { label: '1 kΩ', mult: 1_000 },
  { label: '10 kΩ', mult: 10_000 },
  { label: '100 kΩ', mult: 100_000 },
  { label: '1 MΩ', mult: 1_000_000 },
];

export const ESeriesPage: React.FC = () => {
  const { t } = useI18n();
  const [targetInput, setTargetInput] = useState('3.5k');
  const [activeSeries, setActiveSeries] = useState<ESeriesName>('E24');
  const [decadeMult, setDecadeMult] = useState(1000);

  const parsedTarget = useMemo(() => parseResistance(targetInput), [targetInput]);
  const valid = Number.isFinite(parsedTarget) && parsedTarget > 0;
  const matches = useMemo(() => (valid ? findNearestAcrossAllSeries(parsedTarget) : []), [valid, parsedTarget]);

  const info = E_SERIES[activeSeries];
  const scaleBase = info.digits === 2 ? 10 : 100;

  return (
    <div className="space-y-6">
      <PageHeader title={t.eSeries.title} subtitle={t.eSeries.subtitle} />

      <div className="dl-card p-5">
        <div className="max-w-sm">
          <FieldLabel htmlFor="es-target">{t.eSeries.targetInput}</FieldLabel>
          <input
            id="es-target"
            type="text"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            className="dl-input w-full px-3 py-2 text-sm font-mono-num"
            placeholder="3.5k"
          />
          {!valid && (
            <p className="text-xs mt-1.5" style={{ color: 'var(--dl-danger)' }}>
              {t.common.invalidValue}
            </p>
          )}
        </div>

        {valid && (
          <div className="overflow-x-auto mt-5">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b text-left" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-ink-muted)' }}>
                  <th className="py-2 pr-3">{t.eSeries.colSeries}</th>
                  <th className="py-2 pr-3">{t.eSeries.colTol}</th>
                  <th className="py-2 pr-3">{t.eSeries.colLower}</th>
                  <th className="py-2 pr-3">{t.eSeries.colClosest}</th>
                  <th className="py-2 pr-3">{t.eSeries.colUpper}</th>
                  <th className="py-2">{t.eSeries.colErr}</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((m) => (
                  <tr
                    key={m.series}
                    className="border-b last:border-b-0 cursor-pointer"
                    onClick={() => setActiveSeries(m.series)}
                    style={{
                      borderColor: 'var(--dl-border)',
                      backgroundColor: activeSeries === m.series ? 'var(--dl-accent-soft)' : 'transparent',
                    }}
                  >
                    <td className="py-2.5 pr-3 font-mono-num font-bold">{m.series}</td>
                    <td className="py-2.5 pr-3 font-mono-num">{`±${E_SERIES[m.series].typicalTolerancePercent}%`}</td>
                    <td className="py-2.5 pr-3 font-mono-num">
                      {formatResistance(m.lower)}{' '}
                      <span style={{ color: 'var(--dl-ink-muted)' }}>
                        ({formatSignedPercent(m.lowerErrorPercent, 2)})
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num font-bold" style={{ color: 'var(--dl-accent)' }}>
                      {formatResistance(m.closest)}
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num">
                      {formatResistance(m.upper)}{' '}
                      <span style={{ color: 'var(--dl-ink-muted)' }}>
                        ({formatSignedPercent(m.upperErrorPercent, 2)})
                      </span>
                    </td>
                    <td className="py-2.5 font-mono-num">
                      {m.exactMatch ? (
                        <Badge tone="success">{t.eSeries.exact}</Badge>
                      ) : (
                        formatSignedPercent(m.closestErrorPercent, 2)
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Table Explorer */}
      <div className="dl-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">{`${t.eSeries.tableTitle} — ${activeSeries}`}</h2>
          <div className="flex flex-wrap gap-1.5">
            {E_SERIES_NAMES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setActiveSeries(s)}
                className="px-2.5 py-1 rounded-md text-xs font-mono-num border"
                style={{
                  backgroundColor: activeSeries === s ? 'var(--dl-accent-soft)' : 'var(--dl-surface)',
                  borderColor: activeSeries === s ? 'var(--dl-accent)' : 'var(--dl-border)',
                  color: activeSeries === s ? 'var(--dl-accent)' : 'var(--dl-ink-muted)',
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs mr-1" style={{ color: 'var(--dl-ink-muted)' }}>
            {t.eSeries.decadePreview}:
          </span>
          {DECADES.map((d) => (
            <button
              key={d.mult}
              type="button"
              onClick={() => setDecadeMult(d.mult)}
              className="px-2.5 py-1 rounded-md text-xs font-mono-num border"
              style={{
                backgroundColor: decadeMult === d.mult ? 'var(--dl-surface-alt)' : 'transparent',
                borderColor: decadeMult === d.mult ? 'var(--dl-accent)' : 'var(--dl-border)',
                color: decadeMult === d.mult ? 'var(--dl-ink)' : 'var(--dl-ink-muted)',
              }}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-1.5">
          {info.baseValues.map((b) => {
            const val = Number(((b / scaleBase) * decadeMult).toPrecision(6));
            return (
              <button
                key={b}
                type="button"
                onClick={() => setTargetInput(formatResistance(val))}
                className="px-1.5 py-2 rounded-md border text-[11px] font-mono-num text-center transition-colors hover:border-teal-500"
                style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface-alt)' }}
              >
                {formatResistance(val, 2)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
