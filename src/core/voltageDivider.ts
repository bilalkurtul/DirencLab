import { type ESeriesName, generateSeriesValues } from './eSeries';

export interface VoltageDividerInput {
  vin: number;
  targetVout: number;
  series: ESeriesName;
  tolerancePercent: number;
  loadOhms?: number;
  minOhms?: number;
  maxOhms?: number;
  maxResults?: number;
}

export interface VoltageDividerSolution {
  r1Ohms: number;
  r2Ohms: number;
  actualVoutUnloaded: number;
  actualVoutLoaded: number;
  errorPercent: number;
  absErrorPercent: number;
  quiescentCurrent: number;
  totalPower: number;
  r1Power: number;
  r2Power: number;
  outputImpedance: number;
  minVoutWorstCase: number;
  maxVoutWorstCase: number;
  loadDropPercent: number;
}

export function evaluateDividerPair(
  vin: number,
  r1Ohms: number,
  r2Ohms: number,
  tolerancePercent: number,
  loadOhms?: number,
): {
  actualVoutUnloaded: number;
  actualVoutLoaded: number;
  quiescentCurrent: number;
  totalPower: number;
  r1Power: number;
  r2Power: number;
  outputImpedance: number;
  minVoutWorstCase: number;
  maxVoutWorstCase: number;
  loadDropPercent: number;
} {
  const hasLoad = loadOhms !== undefined && Number.isFinite(loadOhms) && loadOhms > 0;
  const r2Eff = hasLoad ? (r2Ohms * loadOhms!) / (r2Ohms + loadOhms!) : r2Ohms;

  const actualVoutUnloaded = vin * (r2Ohms / (r1Ohms + r2Ohms));
  const actualVoutLoaded = vin * (r2Eff / (r1Ohms + r2Eff));

  const quiescentCurrent = vin / (r1Ohms + r2Eff);
  const totalPower = vin * quiescentCurrent;
  const r1Power = quiescentCurrent * quiescentCurrent * r1Ohms;
  const r2Power = (actualVoutLoaded * actualVoutLoaded) / r2Ohms;
  const outputImpedance = (r1Ohms * r2Ohms) / (r1Ohms + r2Ohms);

  // Worst-case tolerance bounds (with load considered fixed/nominal if provided)
  const tol = Math.max(0, tolerancePercent) / 100;
  const r1Min = r1Ohms * (1 - tol);
  const r1Max = r1Ohms * (1 + tol);
  const r2Min = r2Ohms * (1 - tol);
  const r2Max = r2Ohms * (1 + tol);

  const r2MinEff = hasLoad ? (r2Min * loadOhms!) / (r2Min + loadOhms!) : r2Min;
  const r2MaxEff = hasLoad ? (r2Max * loadOhms!) / (r2Max + loadOhms!) : r2Max;

  // Lowest Vout occurs at R1 max and R2 min; highest at R1 min and R2 max
  const minVoutWorstCase = vin * (r2MinEff / (r1Max + r2MinEff));
  const maxVoutWorstCase = vin * (r2MaxEff / (r1Min + r2MaxEff));

  const loadDropPercent =
    actualVoutUnloaded > 0
      ? ((actualVoutUnloaded - actualVoutLoaded) / actualVoutUnloaded) * 100
      : 0;

  return {
    actualVoutUnloaded,
    actualVoutLoaded,
    quiescentCurrent,
    totalPower,
    r1Power,
    r2Power,
    outputImpedance,
    minVoutWorstCase,
    maxVoutWorstCase,
    loadDropPercent,
  };
}

export function designVoltageDivider(input: VoltageDividerInput): VoltageDividerSolution[] {
  const {
    vin,
    targetVout,
    series,
    tolerancePercent,
    loadOhms,
    minOhms = 100,
    maxOhms = 1_000_000,
    maxResults = 15,
  } = input;

  if (
    !Number.isFinite(vin) ||
    !Number.isFinite(targetVout) ||
    vin <= 0 ||
    targetVout <= 0 ||
    targetVout >= vin ||
    minOhms <= 0 ||
    maxOhms < minOhms
  ) {
    return [];
  }

  const values = generateSeriesValues(series, minOhms, maxOhms);
  const candidates: VoltageDividerSolution[] = [];

  // For each R2, binary-search the optimal R1 (considering optional load)
  const hasLoad = loadOhms !== undefined && Number.isFinite(loadOhms) && loadOhms > 0;
  const idealRatio = (vin - targetVout) / targetVout;

  for (const r2 of values) {
    const r2Eff = hasLoad ? (r2 * loadOhms!) / (r2 + loadOhms!) : r2;
    const idealR1 = r2Eff * idealRatio;
    if (idealR1 < minOhms * 0.5 || idealR1 > maxOhms * 2) continue;

    // Binary search nearest R1
    let lo = 0;
    let hi = values.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (values[mid] < idealR1) lo = mid + 1;
      else hi = mid;
    }

    const indices = new Set<number>([lo]);
    if (lo > 0) indices.add(lo - 1);
    if (lo + 1 < values.length) indices.add(lo + 1);

    for (const idx of indices) {
      const r1 = values[idx];
      const evalRes = evaluateDividerPair(vin, r1, r2, tolerancePercent, loadOhms);
      const errorPercent = ((evalRes.actualVoutLoaded - targetVout) / targetVout) * 100;
      candidates.push({
        r1Ohms: r1,
        r2Ohms: r2,
        ...evalRes,
        errorPercent,
        absErrorPercent: Math.abs(errorPercent),
      });
    }
  }

  candidates.sort((a, b) => {
    if (Math.abs(a.absErrorPercent - b.absErrorPercent) > 1e-4) {
      return a.absErrorPercent - b.absErrorPercent;
    }
    // Prefer moderate current consumption around 10k-100k total resistance
    return a.totalPower - b.totalPower;
  });

  return candidates.slice(0, maxResults);
}
