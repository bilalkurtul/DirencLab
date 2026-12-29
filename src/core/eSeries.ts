/**
 * Verified IEC 60063 preferred number series (E6, E12, E24, E48, E96, E192).
 */

export type ESeriesName = 'E6' | 'E12' | 'E24' | 'E48' | 'E96' | 'E192';

export interface ESeriesInfo {
  name: ESeriesName;
  typicalTolerancePercent: number;
  baseValues: readonly number[];
  digits: 2 | 3;
}

export const E6_VALUES: readonly number[] = [10, 15, 22, 33, 47, 68];

export const E12_VALUES: readonly number[] = [
  10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82,
];

export const E24_VALUES: readonly number[] = [
  10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30,
  33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91,
];

export const E48_VALUES: readonly number[] = [
  100, 105, 110, 115, 121, 127, 133, 140, 147, 154, 162, 169,
  178, 187, 196, 205, 215, 226, 237, 249, 261, 274, 287, 301,
  316, 332, 348, 365, 383, 402, 422, 442, 464, 487, 511, 536,
  562, 590, 619, 649, 681, 715, 750, 787, 825, 866, 909, 953,
];

export const E96_VALUES: readonly number[] = [
  100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130,
  133, 137, 140, 143, 147, 150, 154, 158, 162, 165, 169, 174,
  178, 182, 187, 191, 196, 200, 205, 210, 215, 221, 226, 232,
  237, 243, 249, 255, 261, 267, 274, 280, 287, 294, 301, 309,
  316, 324, 332, 340, 348, 357, 365, 374, 383, 392, 402, 412,
  422, 432, 442, 453, 464, 475, 487, 499, 511, 523, 536, 549,
  562, 576, 590, 604, 619, 634, 649, 665, 681, 698, 715, 732,
  750, 768, 787, 806, 825, 845, 866, 887, 909, 931, 953, 976,
];

export const E192_VALUES: readonly number[] = [
  100, 101, 102, 104, 105, 106, 107, 109, 110, 111, 113, 114, 115, 117, 118, 120,
  121, 123, 124, 126, 127, 129, 130, 132, 133, 135, 137, 138, 140, 142, 143, 145,
  147, 149, 150, 152, 154, 156, 158, 160, 162, 164, 165, 167, 169, 172, 174, 176,
  178, 180, 182, 184, 187, 189, 191, 193, 196, 198, 200, 203, 205, 208, 210, 213,
  215, 218, 221, 223, 226, 229, 232, 234, 237, 240, 243, 246, 249, 252, 255, 258,
  261, 264, 267, 271, 274, 277, 280, 284, 287, 291, 294, 298, 301, 305, 309, 312,
  316, 320, 324, 328, 332, 336, 340, 344, 348, 352, 357, 361, 365, 370, 374, 379,
  383, 388, 392, 397, 402, 407, 412, 417, 422, 427, 432, 437, 442, 448, 453, 459,
  464, 470, 475, 481, 487, 493, 499, 505, 511, 517, 523, 530, 536, 542, 549, 556,
  562, 569, 576, 583, 590, 597, 604, 612, 619, 626, 634, 642, 649, 657, 665, 673,
  681, 690, 698, 706, 715, 723, 732, 741, 750, 759, 768, 777, 787, 796, 806, 816,
  825, 835, 845, 856, 866, 876, 887, 898, 909, 920, 931, 942, 953, 965, 976, 988,
];

export const E_SERIES: Record<ESeriesName, ESeriesInfo> = {
  E6: { name: 'E6', typicalTolerancePercent: 20, baseValues: E6_VALUES, digits: 2 },
  E12: { name: 'E12', typicalTolerancePercent: 10, baseValues: E12_VALUES, digits: 2 },
  E24: { name: 'E24', typicalTolerancePercent: 5, baseValues: E24_VALUES, digits: 2 },
  E48: { name: 'E48', typicalTolerancePercent: 2, baseValues: E48_VALUES, digits: 3 },
  E96: { name: 'E96', typicalTolerancePercent: 1, baseValues: E96_VALUES, digits: 3 },
  E192: { name: 'E192', typicalTolerancePercent: 0.5, baseValues: E192_VALUES, digits: 3 },
};

export const E_SERIES_NAMES: readonly ESeriesName[] = ['E6', 'E12', 'E24', 'E48', 'E96', 'E192'];

export function generateSeriesValues(
  series: ESeriesName,
  minOhms = 1,
  maxOhms = 10_000_000,
): number[] {
  const info = E_SERIES[series];
  const scaleBase = info.digits === 2 ? 10 : 100;
  const minDecade = Math.floor(Math.log10(Math.max(minOhms, 1e-3))) - 1;
  const maxDecade = Math.ceil(Math.log10(Math.max(maxOhms, minOhms))) + 1;
  const result: number[] = [];

  for (let d = minDecade; d <= maxDecade; d++) {
    const mult = Math.pow(10, d);
    for (const base of info.baseValues) {
      const value = Number(((base / scaleBase) * mult).toPrecision(6));
      if (value >= minOhms * (1 - 1e-9) && value <= maxOhms * (1 + 1e-9)) {
        result.push(value);
      }
    }
  }

  return result;
}

export interface NearestSeriesMatch {
  series: ESeriesName;
  targetOhms: number;
  closest: number;
  closestErrorPercent: number;
  lower: number;
  lowerErrorPercent: number;
  upper: number;
  upperErrorPercent: number;
  exactMatch: boolean;
}

export function findNearestInSeries(targetOhms: number, series: ESeriesName): NearestSeriesMatch | null {
  if (!Number.isFinite(targetOhms) || targetOhms <= 0) return null;

  const decade = Math.floor(Math.log10(targetOhms));
  const candidates = generateSeriesValues(
    series,
    Math.pow(10, decade - 1),
    Math.pow(10, decade + 2),
  );

  let lower = candidates[0];
  let upper = candidates[candidates.length - 1];
  let closest = candidates[0];
  let bestRelErr = Number.POSITIVE_INFINITY;

  for (const val of candidates) {
    if (val <= targetOhms * (1 + 1e-12)) {
      lower = val;
    }
    if (val >= targetOhms * (1 - 1e-12) && upper === candidates[candidates.length - 1]) {
      upper = val;
    }
    const rel = Math.abs(val - targetOhms) / targetOhms;
    if (rel < bestRelErr) {
      bestRelErr = rel;
      closest = val;
    }
  }

  const closestErrorPercent = ((closest - targetOhms) / targetOhms) * 100;
  const lowerErrorPercent = ((lower - targetOhms) / targetOhms) * 100;
  const upperErrorPercent = ((upper - targetOhms) / targetOhms) * 100;

  return {
    series,
    targetOhms,
    closest,
    closestErrorPercent,
    lower,
    lowerErrorPercent,
    upper,
    upperErrorPercent,
    exactMatch: Math.abs(closestErrorPercent) < 1e-6,
  };
}

export function findNearestAcrossAllSeries(targetOhms: number): NearestSeriesMatch[] {
  return E_SERIES_NAMES.map((s) => findNearestInSeries(targetOhms, s)).filter(
    (m): m is NearestSeriesMatch => m !== null,
  );
}
