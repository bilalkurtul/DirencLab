export type UnitDimension = 'resistance' | 'voltage' | 'current' | 'power' | 'capacitance' | 'frequency' | 'time';

const SI_PREFIXES: Record<string, number> = {
  p: 1e-12,
  n: 1e-9,
  u: 1e-6,
  µ: 1e-6,
  μ: 1e-6,
  m: 1e-3,
  '': 1,
  k: 1e3,
  K: 1e3,
  M: 1e6,
  G: 1e9,
};

/**
 * Parses human-entered resistance values including RKM shorthand
 * such as "4k7", "2M2", "10R", "R47", "4,7kΩ", "100 mΩ", "1.5k".
 */
export function parseResistance(input: string): number {
  const raw = input.trim();
  if (!raw) return Number.NaN;

  // Normalize Turkish decimal comma, omega symbol, and whitespace
  const cleaned = raw
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/ohms?|ohm/gi, '')
    .replace(/[ΩΩ]/g, '');

  if (!cleaned) return Number.NaN;

  // Reject explicit signs or unexpected characters later; check RKM shorthand first (e.g., 4k7, 2M2, 0R47, R22)
  const rkmMatch = cleaned.match(/^([+-]?)(\d*)([rRkKmMgG])(\d+)$/);
  if (rkmMatch) {
    const [, sign, intPart, unitChar, fracPart] = rkmMatch;
    if (sign === '-') return Number.NaN;
    const num = Number(`${intPart || '0'}.${fracPart}`);
    const factor =
      unitChar === 'r' || unitChar === 'R'
        ? 1
        : unitChar === 'k' || unitChar === 'K'
          ? 1e3
          : unitChar === 'm'
            ? 1e-3
            : unitChar === 'M'
              ? 1e6
              : 1e9;
    return Number.isFinite(num) ? num * factor : Number.NaN;
  }

  // Standard number + optional SI prefix (e.g. 4.7k, 100m, 220, 1.2e3)
  const stdMatch = cleaned.match(/^([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)([pnuµμmkKMG]?|[rR])$/);
  if (!stdMatch) return Number.NaN;

  const num = Number(stdMatch[1]);
  const suffix = stdMatch[2];
  if (!Number.isFinite(num)) return Number.NaN;

  if (suffix === 'r' || suffix === 'R' || suffix === '') return num;
  const factor = SI_PREFIXES[suffix];
  return factor !== undefined ? num * factor : Number.NaN;
}

/**
 * Parses a numeric value with optional SI prefix and base unit symbol.
 * Accepts both dot and comma decimal separators.
 */
export function parseSIValue(input: string, baseUnit: string): number {
  const raw = input.trim();
  if (!raw) return Number.NaN;

  const escapedUnit = baseUnit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const cleaned = raw
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(new RegExp(`${escapedUnit}$`, 'i'), '');

  const match = cleaned.match(/^([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)([pnuµμmkKMG]?)$/);
  if (!match) return Number.NaN;

  const num = Number(match[1]);
  const prefix = match[2];
  if (!Number.isFinite(num)) return Number.NaN;

  const factor = SI_PREFIXES[prefix];
  return factor !== undefined ? num * factor : Number.NaN;
}

export function trimZeros(value: number, maxDecimals = 3): string {
  if (!Number.isFinite(value)) return '—';
  const fixed = value.toFixed(maxDecimals);
  return fixed.replace(/\.?0+$/, '');
}

export function formatResistance(ohms: number, maxDecimals = 3): string {
  if (!Number.isFinite(ohms)) return '—';
  const abs = Math.abs(ohms);
  const sign = ohms < 0 ? '-' : '';
  if (abs === 0) return '0 Ω';
  if (abs >= 1e9) return `${sign}${trimZeros(abs / 1e9, maxDecimals)} GΩ`;
  if (abs >= 1e6) return `${sign}${trimZeros(abs / 1e6, maxDecimals)} MΩ`;
  if (abs >= 1e3) return `${sign}${trimZeros(abs / 1e3, maxDecimals)} kΩ`;
  if (abs >= 1) return `${sign}${trimZeros(abs, maxDecimals)} Ω`;
  if (abs >= 1e-3) return `${sign}${trimZeros(abs * 1e3, maxDecimals)} mΩ`;
  return `${sign}${trimZeros(abs * 1e6, maxDecimals)} µΩ`;
}

export function formatResistanceCompact(ohms: number): string {
  if (!Number.isFinite(ohms) || ohms < 0) return '—';
  if (ohms >= 1e6) return `${trimZeros(ohms / 1e6, 2)}M`;
  if (ohms >= 1e3) return `${trimZeros(ohms / 1e3, 2)}k`;
  if (ohms >= 1) return `${trimZeros(ohms, 2)}Ω`;
  return `${trimZeros(ohms * 1e3, 1)}mΩ`;
}

export function formatVoltage(volts: number, maxDecimals = 3): string {
  if (!Number.isFinite(volts)) return '—';
  const abs = Math.abs(volts);
  const sign = volts < 0 ? '-' : '';
  if (abs === 0) return '0 V';
  if (abs >= 1e3) return `${sign}${trimZeros(abs / 1e3, maxDecimals)} kV`;
  if (abs >= 1) return `${sign}${trimZeros(abs, maxDecimals)} V`;
  if (abs >= 1e-3) return `${sign}${trimZeros(abs * 1e3, maxDecimals)} mV`;
  return `${sign}${trimZeros(abs * 1e6, maxDecimals)} µV`;
}

export function formatCurrent(amps: number, maxDecimals = 3): string {
  if (!Number.isFinite(amps)) return '—';
  const abs = Math.abs(amps);
  const sign = amps < 0 ? '-' : '';
  if (abs === 0) return '0 A';
  if (abs >= 1) return `${sign}${trimZeros(abs, maxDecimals)} A`;
  if (abs >= 1e-3) return `${sign}${trimZeros(abs * 1e3, maxDecimals)} mA`;
  if (abs >= 1e-6) return `${sign}${trimZeros(abs * 1e6, maxDecimals)} µA`;
  return `${sign}${trimZeros(abs * 1e9, maxDecimals)} nA`;
}

export function formatPower(watts: number, maxDecimals = 3): string {
  if (!Number.isFinite(watts)) return '—';
  const abs = Math.abs(watts);
  const sign = watts < 0 ? '-' : '';
  if (abs === 0) return '0 W';
  if (abs >= 1e3) return `${sign}${trimZeros(abs / 1e3, maxDecimals)} kW`;
  if (abs >= 1) return `${sign}${trimZeros(abs, maxDecimals)} W`;
  if (abs >= 1e-3) return `${sign}${trimZeros(abs * 1e3, maxDecimals)} mW`;
  return `${sign}${trimZeros(abs * 1e6, maxDecimals)} µW`;
}

export function formatFrequency(hz: number, maxDecimals = 3): string {
  if (!Number.isFinite(hz)) return '—';
  const abs = Math.abs(hz);
  if (abs === 0) return '0 Hz';
  if (abs >= 1e9) return `${trimZeros(abs / 1e9, maxDecimals)} GHz`;
  if (abs >= 1e6) return `${trimZeros(abs / 1e6, maxDecimals)} MHz`;
  if (abs >= 1e3) return `${trimZeros(abs / 1e3, maxDecimals)} kHz`;
  return `${trimZeros(abs, maxDecimals)} Hz`;
}

export function formatTime(seconds: number, maxDecimals = 3): string {
  if (!Number.isFinite(seconds)) return '—';
  const abs = Math.abs(seconds);
  if (abs === 0) return '0 s';
  if (abs >= 1) return `${trimZeros(abs, maxDecimals)} s`;
  if (abs >= 1e-3) return `${trimZeros(abs * 1e3, maxDecimals)} ms`;
  if (abs >= 1e-6) return `${trimZeros(abs * 1e6, maxDecimals)} µs`;
  return `${trimZeros(abs * 1e9, maxDecimals)} ns`;
}

export function formatCapacitance(farads: number, maxDecimals = 3): string {
  if (!Number.isFinite(farads)) return '—';
  const abs = Math.abs(farads);
  if (abs === 0) return '0 F';
  if (abs >= 1) return `${trimZeros(abs, maxDecimals)} F`;
  if (abs >= 1e-3) return `${trimZeros(abs * 1e3, maxDecimals)} mF`;
  if (abs >= 1e-6) return `${trimZeros(abs * 1e6, maxDecimals)} µF`;
  if (abs >= 1e-9) return `${trimZeros(abs * 1e9, maxDecimals)} nF`;
  return `${trimZeros(abs * 1e12, maxDecimals)} pF`;
}

export function formatPercent(percent: number, decimals = 2): string {
  if (!Number.isFinite(percent)) return '—';
  return `${percent >= 0 ? '' : ''}${percent.toFixed(decimals)}%`;
}

export function formatSignedPercent(percent: number, decimals = 2): string {
  if (!Number.isFinite(percent)) return '—';
  const sign = percent > 0 ? '+' : '';
  return `${sign}${percent.toFixed(decimals)}%`;
}

export function relativeErrorPercent(actual: number, target: number): number {
  if (!Number.isFinite(actual) || !Number.isFinite(target) || target === 0) {
    return Number.NaN;
  }
  return ((actual - target) / target) * 100;
}
