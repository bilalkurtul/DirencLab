import React, { useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import {
  type BandCount,
  COLOR_DEFS,
  type ResistorColor,
  TCR_COLORS,
  TOLERANCE_COLORS,
  decodeColorBands,
  encodeResistanceToBands,
  getAllowedColorsForSlot,
  getDefaultBands,
} from '../core/colorCode';
import { downloadSvgAsPng, downloadSvgElement } from '../core/export';
import { formatResistance, formatSignedPercent, parseResistance } from '../core/units';
import { ResistorSvg } from '../components/ResistorSvg';
import { AlertBox, FieldLabel, MetricTile, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';

const REFERENCE_ORDER: ResistorColor[] = [
  'black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white', 'gold', 'silver', 'pink', 'none',
];

function formatMultiplier(m: number): string {
  if (m >= 1e9) return `×${m / 1e9}G`;
  if (m >= 1e6) return `×${m / 1e6}M`;
  if (m >= 1e3) return `×${m / 1e3}k`;
  return `×${m}`;
}

export const ColorCodePage: React.FC = () => {
  const { lang, t } = useI18n();
  const svgRef = useRef<SVGSVGElement>(null);

  const [mode, setMode] = useState<'fromColor' | 'fromValue'>('fromColor');
  const [bandCount, setBandCount] = useState<BandCount>(4);
  const [bands, setBands] = useState<ResistorColor[]>(getDefaultBands(4));
  const [activeSlot, setActiveSlot] = useState<number>(0);

  const [valueInput, setValueInput] = useState('4k7');
  const [targetTol, setTargetTol] = useState(5);
  const [targetTcr, setTargetTcr] = useState(50);

  const handleBandCountChange = (count: BandCount) => {
    setBandCount(count);
    setBands(getDefaultBands(count));
    setActiveSlot(0);
    if (count === 3) setTargetTol(20);
    else if (count === 4) setTargetTol(5);
    else setTargetTol(1);
  };

  const decoded = useMemo(() => decodeColorBands(bandCount, bands), [bandCount, bands]);
  const parsedValue = useMemo(() => parseResistance(valueInput), [valueInput]);
  const encoded = useMemo(
    () =>
      Number.isFinite(parsedValue) && parsedValue > 0
        ? encodeResistanceToBands(parsedValue, bandCount, targetTol, targetTcr)
        : null,
    [parsedValue, bandCount, targetTol, targetTcr],
  );

  const activeBands = mode === 'fromColor' ? bands : encoded?.bands ?? getDefaultBands(bandCount);

  const slotLabels = useMemo(() => {
    if (bandCount === 3) return [t.colorCode.bandLabels.digit1, t.colorCode.bandLabels.digit2, t.colorCode.bandLabels.multiplier];
    if (bandCount === 4) return [t.colorCode.bandLabels.digit1, t.colorCode.bandLabels.digit2, t.colorCode.bandLabels.multiplier, t.colorCode.bandLabels.tolerance];
    if (bandCount === 5) return [t.colorCode.bandLabels.digit1, t.colorCode.bandLabels.digit2, t.colorCode.bandLabels.digit3, t.colorCode.bandLabels.multiplier, t.colorCode.bandLabels.tolerance];
    return [t.colorCode.bandLabels.digit1, t.colorCode.bandLabels.digit2, t.colorCode.bandLabels.digit3, t.colorCode.bandLabels.multiplier, t.colorCode.bandLabels.tolerance, t.colorCode.bandLabels.tcr];
  }, [bandCount, t]);

  const setBandAt = (idx: number, color: ResistorColor) => {
    setBands((prev) => {
      const next = [...prev];
      next[idx] = color;
      return next;
    });
  };

  const colorName = (c: ResistorColor) => (lang === 'tr' ? COLOR_DEFS[c].labelTr : COLOR_DEFS[c].labelEn);

  const displayOhms = mode === 'fromColor' ? decoded?.resistanceOhms : encoded?.actualOhms;
  const displayTol = mode === 'fromColor' ? decoded?.tolerancePercent : encoded?.tolerancePercent;
  const displayTcr = mode === 'fromColor' ? decoded?.tcrPpm : encoded?.tcrPpm;
  const minOhms = displayOhms !== undefined && displayTol !== undefined ? displayOhms * (1 - displayTol / 100) : undefined;
  const maxOhms = displayOhms !== undefined && displayTol !== undefined ? displayOhms * (1 + displayTol / 100) : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.colorCode.title}
        subtitle={t.colorCode.subtitle}
        actions={
          <>
            <button
              type="button"
              className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
              onClick={() => svgRef.current && downloadSvgElement(svgRef.current, `resistor-${bandCount}band.svg`)}
            >
              <Download className="w-3.5 h-3.5" />
              {t.common.exportSvg}
            </button>
            <button
              type="button"
              className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
              onClick={() => svgRef.current && void downloadSvgAsPng(svgRef.current, `resistor-${bandCount}band.png`)}
            >
              <Download className="w-3.5 h-3.5" />
              {t.common.exportPng}
            </button>
          </>
        }
      />

      {/* Mode & Band Count */}
      <div className="dl-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg p-1 gap-1" style={{ backgroundColor: 'var(--dl-surface-alt)' }}>
          {(['fromColor', 'fromValue'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors"
              style={{
                backgroundColor: mode === m ? 'var(--dl-surface)' : 'transparent',
                color: mode === m ? 'var(--dl-accent)' : 'var(--dl-ink-muted)',
              }}
            >
              {m === 'fromColor' ? t.colorCode.modeFromColor : t.colorCode.modeFromValue}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium" style={{ color: 'var(--dl-ink-muted)' }}>
            {t.colorCode.bandCount}:
          </span>
          {([3, 4, 5, 6] as BandCount[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => handleBandCountChange(c)}
              className="w-9 h-8 rounded-lg text-xs font-mono-num font-semibold border transition-colors"
              style={{
                backgroundColor: bandCount === c ? 'var(--dl-accent-soft)' : 'var(--dl-surface)',
                borderColor: bandCount === c ? 'var(--dl-accent)' : 'var(--dl-border)',
                color: bandCount === c ? 'var(--dl-accent)' : 'var(--dl-ink)',
              }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive SVG Preview */}
      <div className="dl-card p-5">
        <div className="max-w-2xl mx-auto">
          <ResistorSvg
            ref={svgRef}
            bandCount={bandCount}
            bands={activeBands}
            labels={slotLabels}
            activeSlot={mode === 'fromColor' ? activeSlot : null}
            onSelectSlot={mode === 'fromColor' ? setActiveSlot : undefined}
          />
        </div>
      </div>

      {/* Metric readouts */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${bandCount === 6 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-3.5`}>
        <MetricTile
          label={t.colorCode.nominal}
          value={displayOhms !== undefined ? formatResistance(displayOhms) : '—'}
          tone="accent"
        />
        <MetricTile
          label={t.common.tolerance}
          value={displayTol !== undefined ? `±${displayTol}%` : '—'}
        />
        <MetricTile
          label={t.colorCode.range}
          value={
            minOhms !== undefined && maxOhms !== undefined
              ? `${formatResistance(minOhms)} – ${formatResistance(maxOhms)}`
              : '—'
          }
        />
        {bandCount === 6 && (
          <MetricTile
            label={t.colorCode.tcr}
            value={displayTcr !== undefined ? `${displayTcr} ppm/K` : '—'}
            tone="amber"
          />
        )}
      </div>

      {/* Controls */}
      <div className="dl-card p-5">
        {mode === 'fromColor' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {slotLabels.map((lbl, idx) => {
                const selectedColor = bands[idx];
                const def = COLOR_DEFS[selectedColor];
                const active = activeSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveSlot(idx)}
                    className="px-3 py-2 rounded-lg border text-xs flex items-center gap-2 transition-colors"
                    style={{
                      borderColor: active ? 'var(--dl-accent)' : 'var(--dl-border)',
                      backgroundColor: active ? 'var(--dl-accent-soft)' : 'var(--dl-surface)',
                    }}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border"
                      style={{
                        backgroundColor: selectedColor === 'none' ? 'transparent' : def.hex,
                        borderColor: '#64748b',
                      }}
                    />
                    <span className="font-medium">{lbl}</span>
                    <span className="font-mono-num" style={{ color: 'var(--dl-ink-muted)' }}>
                      {colorName(selectedColor)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-2 pt-1">
              {getAllowedColorsForSlot(bandCount, activeSlot).map((color) => {
                const def = COLOR_DEFS[color];
                const selected = bands[activeSlot] === color;
                const sigDigits = bandCount <= 4 ? 2 : 3;
                let hint = '';
                if (activeSlot < sigDigits && def.digit !== undefined) hint = String(def.digit);
                else if (activeSlot === sigDigits && def.multiplier !== undefined) hint = formatMultiplier(def.multiplier);
                else if (activeSlot === sigDigits + 1 && def.tolerancePercent !== undefined) hint = `±${def.tolerancePercent}%`;
                else if (activeSlot === 5 && def.tcrPpm !== undefined) hint = `${def.tcrPpm} ppm`;

                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setBandAt(activeSlot, color)}
                    className="p-2.5 rounded-lg border text-left transition-all flex flex-col gap-1"
                    style={{
                      borderColor: selected ? 'var(--dl-accent)' : 'var(--dl-border)',
                      boxShadow: selected ? '0 0 0 2px var(--dl-accent-soft)' : undefined,
                      backgroundColor: 'var(--dl-surface)',
                    }}
                  >
                    <div
                      className="h-5 rounded border"
                      style={{
                        backgroundColor: color === 'none' ? 'transparent' : def.hex,
                        borderColor: color === 'none' ? '#64748b' : 'rgba(15,23,42,0.18)',
                        borderStyle: color === 'none' ? 'dashed' : 'solid',
                      }}
                    />
                    <div className="text-xs font-medium truncate">{colorName(color)}</div>
                    <div className="text-[11px] font-mono-num" style={{ color: 'var(--dl-ink-muted)' }}>
                      {hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <FieldLabel htmlFor="cc-value-input">{t.colorCode.targetInput}</FieldLabel>
              <input
                id="cc-value-input"
                type="text"
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                className="dl-input w-full px-3 py-2 text-sm font-mono-num"
              />
              {parsedValue === 0 && (
                <p className="text-xs mt-1.5" style={{ color: 'var(--dl-amber)' }}>
                  {t.colorCode.zeroOhmTip}
                </p>
              )}
              {encoded && Math.abs(encoded.errorPercent) > 1e-4 && (
                <p className="text-xs mt-1.5 font-mono-num" style={{ color: 'var(--dl-amber)' }}>
                  {`${t.colorCode.encodedNote}: ${formatSignedPercent(encoded.errorPercent, 3)}`}
                </p>
              )}
            </div>

            {bandCount >= 4 && (
              <div>
                <FieldLabel htmlFor="cc-tol-select">{t.common.tolerance}</FieldLabel>
                <select
                  id="cc-tol-select"
                  value={targetTol}
                  onChange={(e) => setTargetTol(Number(e.target.value))}
                  className="dl-input w-full px-3 py-2 text-sm font-mono-num"
                >
                  {TOLERANCE_COLORS.map((c) => {
                    const tol = COLOR_DEFS[c].tolerancePercent!;
                    return (
                      <option key={c} value={tol}>
                        {`±${tol}% (${colorName(c)})`}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {bandCount === 6 && (
              <div>
                <FieldLabel htmlFor="cc-tcr-select">{t.colorCode.tcr}</FieldLabel>
                <select
                  id="cc-tcr-select"
                  value={targetTcr}
                  onChange={(e) => setTargetTcr(Number(e.target.value))}
                  className="dl-input w-full px-3 py-2 text-sm font-mono-num"
                >
                  {TCR_COLORS.map((c) => {
                    const ppm = COLOR_DEFS[c].tcrPpm!;
                    return (
                      <option key={c} value={ppm}>
                        {`${ppm} ppm/K (${colorName(c)})`}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
          </div>
        )}
      </div>

      <AlertBox variant="info">{t.colorCode.zeroOhmTip}</AlertBox>

      {/* Reference Table */}
      <div className="dl-card p-5 overflow-x-auto">
        <h2 className="text-sm font-semibold mb-3">{t.colorCode.referenceTitle}</h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b text-left" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-ink-muted)' }}>
              <th className="py-2 pr-3">{t.colorCode.colorCol}</th>
              <th className="py-2 pr-3">{t.colorCode.digitCol}</th>
              <th className="py-2 pr-3">{t.colorCode.multCol}</th>
              <th className="py-2 pr-3">{t.colorCode.tolCol}</th>
              <th className="py-2">{t.colorCode.tcrCol}</th>
            </tr>
          </thead>
          <tbody>
            {REFERENCE_ORDER.map((c) => {
              const def = COLOR_DEFS[c];
              return (
                <tr key={c} className="border-b last:border-b-0" style={{ borderColor: 'var(--dl-border)' }}>
                  <td className="py-2 pr-3">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="w-4 h-3 rounded-sm border shrink-0"
                        style={{
                          backgroundColor: c === 'none' ? 'transparent' : def.hex,
                          borderColor: '#64748b',
                          borderStyle: c === 'none' ? 'dashed' : 'solid',
                        }}
                      />
                      {colorName(c)}
                    </span>
                  </td>
                  <td className="py-2 pr-3 font-mono-num">{def.digit ?? '—'}</td>
                  <td className="py-2 pr-3 font-mono-num">{def.multiplier !== undefined ? formatMultiplier(def.multiplier) : '—'}</td>
                  <td className="py-2 pr-3 font-mono-num">{def.tolerancePercent !== undefined ? `±${def.tolerancePercent}%` : '—'}</td>
                  <td className="py-2 font-mono-num">{def.tcrPpm !== undefined ? `${def.tcrPpm} ppm/K` : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
