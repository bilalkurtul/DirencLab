/**
 * IEC 60062 resistor color code definitions and bidirectional encoder/decoder.
 * Supports 3-band, 4-band, 5-band, and 6-band axial resistors.
 */

export type ResistorColor =
  | 'black'
  | 'brown'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'violet'
  | 'grey'
  | 'white'
  | 'gold'
  | 'silver'
  | 'pink'
  | 'none';

export type BandCount = 3 | 4 | 5 | 6;

export interface ColorDefinition {
  id: ResistorColor;
  labelTr: string;
  labelEn: string;
  hex: string;
  textHex: string;
  digit?: number;
  multiplier?: number;
  tolerancePercent?: number;
  tcrPpm?: number;
}

export const COLOR_DEFS: Record<ResistorColor, ColorDefinition> = {
  pink: {
    id: 'pink',
    labelTr: 'Pembe',
    labelEn: 'Pink',
    hex: '#F472B6',
    textHex: '#0F172A',
    multiplier: 0.001,
  },
  silver: {
    id: 'silver',
    labelTr: 'Gümüş',
    labelEn: 'Silver',
    hex: '#C0C7D1',
    textHex: '#0F172A',
    multiplier: 0.01,
    tolerancePercent: 10,
  },
  gold: {
    id: 'gold',
    labelTr: 'Altın',
    labelEn: 'Gold',
    hex: '#D4A017',
    textHex: '#0F172A',
    multiplier: 0.1,
    tolerancePercent: 5,
  },
  black: {
    id: 'black',
    labelTr: 'Siyah',
    labelEn: 'Black',
    hex: '#18181B',
    textHex: '#F8FAFC',
    digit: 0,
    multiplier: 1,
    tcrPpm: 250,
  },
  brown: {
    id: 'brown',
    labelTr: 'Kahverengi',
    labelEn: 'Brown',
    hex: '#7C3A16',
    textHex: '#F8FAFC',
    digit: 1,
    multiplier: 10,
    tolerancePercent: 1,
    tcrPpm: 100,
  },
  red: {
    id: 'red',
    labelTr: 'Kırmızı',
    labelEn: 'Red',
    hex: '#DC2626',
    textHex: '#FFFFFF',
    digit: 2,
    multiplier: 100,
    tolerancePercent: 2,
    tcrPpm: 50,
  },
  orange: {
    id: 'orange',
    labelTr: 'Turuncu',
    labelEn: 'Orange',
    hex: '#EA580C',
    textHex: '#FFFFFF',
    digit: 3,
    multiplier: 1e3,
    tcrPpm: 15,
  },
  yellow: {
    id: 'yellow',
    labelTr: 'Sarı',
    labelEn: 'Yellow',
    hex: '#EAB308',
    textHex: '#0F172A',
    digit: 4,
    multiplier: 1e4,
    tcrPpm: 25,
  },
  green: {
    id: 'green',
    labelTr: 'Yeşil',
    labelEn: 'Green',
    hex: '#16A34A',
    textHex: '#FFFFFF',
    digit: 5,
    multiplier: 1e5,
    tolerancePercent: 0.5,
    tcrPpm: 20,
  },
  blue: {
    id: 'blue',
    labelTr: 'Mavi',
    labelEn: 'Blue',
    hex: '#2563EB',
    textHex: '#FFFFFF',
    digit: 6,
    multiplier: 1e6,
    tolerancePercent: 0.25,
    tcrPpm: 10,
  },
  violet: {
    id: 'violet',
    labelTr: 'Mor',
    labelEn: 'Violet',
    hex: '#7C3AED',
    textHex: '#FFFFFF',
    digit: 7,
    multiplier: 1e7,
    tolerancePercent: 0.1,
    tcrPpm: 5,
  },
  grey: {
    id: 'grey',
    labelTr: 'Gri',
    labelEn: 'Grey',
    hex: '#64748B',
    textHex: '#FFFFFF',
    digit: 8,
    multiplier: 1e8,
    tolerancePercent: 0.05,
    tcrPpm: 1,
  },
  white: {
    id: 'white',
    labelTr: 'Beyaz',
    labelEn: 'White',
    hex: '#F1F5F9',
    textHex: '#0F172A',
    digit: 9,
    multiplier: 1e9,
  },
  none: {
    id: 'none',
    labelTr: 'Renksiz',
    labelEn: 'None',
    hex: 'transparent',
    textHex: '#64748B',
    tolerancePercent: 20,
  },
};

export const FIRST_DIGIT_COLORS: ResistorColor[] = [
  'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white',
];

export const DIGIT_COLORS: ResistorColor[] = [
  'black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white',
];

export const MULTIPLIER_COLORS: ResistorColor[] = [
  'pink', 'silver', 'gold', 'black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white',
];

export const TOLERANCE_COLORS: ResistorColor[] = [
  'brown', 'red', 'green', 'blue', 'violet', 'grey', 'gold', 'silver', 'none',
];

export const TCR_COLORS: ResistorColor[] = [
  'black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey',
];

export interface DecodedColorCode {
  bandCount: BandCount;
  bands: ResistorColor[];
  resistanceOhms: number;
  tolerancePercent: number;
  minOhms: number;
  maxOhms: number;
  tcrPpm?: number;
}

export function decodeColorBands(bandCount: BandCount, bands: ResistorColor[]): DecodedColorCode | null {
  if (bands.length < bandCount) return null;

  const sigDigits = bandCount <= 4 ? 2 : 3;
  let significand = 0;

  for (let i = 0; i < sigDigits; i++) {
    const def = COLOR_DEFS[bands[i]];
    if (!def || def.digit === undefined) return null;
    significand = significand * 10 + def.digit;
  }

  const multDef = COLOR_DEFS[bands[sigDigits]];
  if (!multDef || multDef.multiplier === undefined) return null;

  const resistanceOhms = Number((significand * multDef.multiplier).toPrecision(12));

  let tolerancePercent = 20;
  if (bandCount >= 4) {
    const tolDef = COLOR_DEFS[bands[sigDigits + 1]];
    if (!tolDef || tolDef.tolerancePercent === undefined) return null;
    tolerancePercent = tolDef.tolerancePercent;
  }

  let tcrPpm: number | undefined;
  if (bandCount === 6) {
    const tcrDef = COLOR_DEFS[bands[5]];
    if (!tcrDef || tcrDef.tcrPpm === undefined) return null;
    tcrPpm = tcrDef.tcrPpm;
  }

  const delta = (resistanceOhms * tolerancePercent) / 100;
  return {
    bandCount,
    bands: bands.slice(0, bandCount),
    resistanceOhms,
    tolerancePercent,
    minOhms: Math.max(0, resistanceOhms - delta),
    maxOhms: resistanceOhms + delta,
    tcrPpm,
  };
}

export function toleranceToColor(tolerancePercent: number): ResistorColor {
  if (tolerancePercent >= 20) return 'none';
  let best: ResistorColor = 'gold';
  let bestDiff = Number.POSITIVE_INFINITY;
  for (const color of TOLERANCE_COLORS) {
    const val = COLOR_DEFS[color].tolerancePercent;
    if (val === undefined) continue;
    const diff = Math.abs(val - tolerancePercent);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = color;
    }
  }
  return best;
}

export function tcrToColor(tcrPpm: number): ResistorColor {
  let best: ResistorColor = 'brown';
  let bestDiff = Number.POSITIVE_INFINITY;
  for (const color of TCR_COLORS) {
    const val = COLOR_DEFS[color].tcrPpm;
    if (val === undefined) continue;
    const diff = Math.abs(val - tcrPpm);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = color;
    }
  }
  return best;
}

export interface EncodedColorCode {
  bandCount: BandCount;
  bands: ResistorColor[];
  actualOhms: number;
  errorPercent: number;
  tolerancePercent: number;
  tcrPpm?: number;
}

const MULTIPLIER_EXP_TO_COLOR: Array<{ exp: number; color: ResistorColor }> = [
  { exp: -3, color: 'pink' },
  { exp: -2, color: 'silver' },
  { exp: -1, color: 'gold' },
  { exp: 0, color: 'black' },
  { exp: 1, color: 'brown' },
  { exp: 2, color: 'red' },
  { exp: 3, color: 'orange' },
  { exp: 4, color: 'yellow' },
  { exp: 5, color: 'green' },
  { exp: 6, color: 'blue' },
  { exp: 7, color: 'violet' },
  { exp: 8, color: 'grey' },
  { exp: 9, color: 'white' },
];

/**
 * Encodes a positive resistance value into IEC 60062 color bands.
 * Zero-ohm jumper is handled as a single black band note separately;
 * for standard encoding values must be > 0.
 */
export function encodeResistanceToBands(
  ohms: number,
  bandCount: BandCount,
  tolerancePercent = bandCount === 3 ? 20 : bandCount === 4 ? 5 : 1,
  tcrPpm = 50,
): EncodedColorCode | null {
  if (!Number.isFinite(ohms) || ohms <= 0) return null;

  const sigDigits = bandCount <= 4 ? 2 : 3;
  const minSig = Math.pow(10, sigDigits - 1);
  const maxSig = Math.pow(10, sigDigits) - 1;

  // Choose multiplier exponent so significand sits inside [minSig, maxSig]
  const rawExp = Math.floor(Math.log10(ohms)) - (sigDigits - 1);
  const clampedExp = Math.max(-3, Math.min(9, rawExp));

  const multEntry = MULTIPLIER_EXP_TO_COLOR.find((m) => m.exp === clampedExp)!;
  const multValue = Math.pow(10, clampedExp);

  let significand = Math.round(ohms / multValue);
  let finalExp = clampedExp;

  if (significand > maxSig && clampedExp < 9) {
    finalExp = clampedExp + 1;
    significand = Math.round(ohms / Math.pow(10, finalExp));
  } else if (significand < minSig && clampedExp > -3) {
    finalExp = clampedExp - 1;
    significand = Math.round(ohms / Math.pow(10, finalExp));
  }

  significand = Math.max(0, Math.min(maxSig, significand));
  const finalMult = MULTIPLIER_EXP_TO_COLOR.find((m) => m.exp === finalExp) ?? multEntry;
  const padded = String(significand).padStart(sigDigits, '0');
  const digitColors: ResistorColor[] = [...padded].map((ch) => DIGIT_COLORS[Number(ch)] ?? 'black');

  const bands: ResistorColor[] = [...digitColors, finalMult.color];
  let resolvedTolerance = 20;
  let resolvedTcr: number | undefined;

  if (bandCount >= 4) {
    const tolColor = toleranceToColor(tolerancePercent);
    bands.push(tolColor);
    resolvedTolerance = COLOR_DEFS[tolColor].tolerancePercent ?? tolerancePercent;
  }

  if (bandCount === 6) {
    const tcrColor = tcrToColor(tcrPpm);
    bands.push(tcrColor);
    resolvedTcr = COLOR_DEFS[tcrColor].tcrPpm ?? tcrPpm;
  }

  const actualOhms = Number((significand * Math.pow(10, finalExp)).toPrecision(12));
  const errorPercent = ((actualOhms - ohms) / ohms) * 100;

  return {
    bandCount,
    bands,
    actualOhms,
    errorPercent,
    tolerancePercent: resolvedTolerance,
    tcrPpm: resolvedTcr,
  };
}

export function getAllowedColorsForSlot(bandCount: BandCount, slotIndex: number): ResistorColor[] {
  const sigDigits = bandCount <= 4 ? 2 : 3;
  if (slotIndex === 0) return FIRST_DIGIT_COLORS;
  if (slotIndex < sigDigits) return DIGIT_COLORS;
  if (slotIndex === sigDigits) return MULTIPLIER_COLORS;
  if (slotIndex === sigDigits + 1 && bandCount >= 4) return TOLERANCE_COLORS;
  if (slotIndex === 5 && bandCount === 6) return TCR_COLORS;
  return [];
}

export function getDefaultBands(bandCount: BandCount): ResistorColor[] {
  if (bandCount === 3) return ['brown', 'black', 'orange']; // 10 kΩ ±20%
  if (bandCount === 4) return ['yellow', 'violet', 'red', 'gold']; // 4.7 kΩ ±5%
  if (bandCount === 5) return ['brown', 'black', 'black', 'red', 'brown']; // 10 kΩ ±1%
  return ['brown', 'black', 'black', 'red', 'brown', 'red']; // 10 kΩ ±1% 50 ppm/K
}
