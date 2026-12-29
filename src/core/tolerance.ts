export type MonteCarloDistribution = 'uniform' | 'normal' | 'triangular';

export interface TolerancePowerInput {
  nominalOhms: number;
  tolerancePercent: number;
  appliedVoltage: number;
  ratedPowerWatts: number;
  powerReservePercent: number; // e.g. 50% reserve => usable ceiling is 50% of rated
  voltageTolerancePercent?: number;
}

export interface TolerancePowerResult {
  minOhms: number;
  maxOhms: number;
  nominalCurrent: number;
  minCurrent: number;
  maxCurrent: number;
  nominalPower: number;
  minPower: number;
  maxPower: number;
  allowedPowerWatts: number;
  utilizationPercentNominal: number;
  utilizationPercentWorstCase: number;
  withinRatedNominal: boolean;
  withinRatedWorstCase: boolean;
  withinReserveWorstCase: boolean;
}

export function analyzeToleranceAndPower(input: TolerancePowerInput): TolerancePowerResult | null {
  const {
    nominalOhms,
    tolerancePercent,
    appliedVoltage,
    ratedPowerWatts,
    powerReservePercent,
    voltageTolerancePercent = 0,
  } = input;

  if (
    !Number.isFinite(nominalOhms) ||
    nominalOhms <= 0 ||
    !Number.isFinite(tolerancePercent) ||
    tolerancePercent < 0 ||
    tolerancePercent >= 100 ||
    !Number.isFinite(appliedVoltage) ||
    appliedVoltage < 0 ||
    !Number.isFinite(ratedPowerWatts) ||
    ratedPowerWatts <= 0
  ) {
    return null;
  }

  const rTol = tolerancePercent / 100;
  const vTol = Math.max(0, Math.min(99, voltageTolerancePercent)) / 100;

  const minOhms = nominalOhms * (1 - rTol);
  const maxOhms = nominalOhms * (1 + rTol);
  const minV = appliedVoltage * (1 - vTol);
  const maxV = appliedVoltage * (1 + vTol);

  const nominalCurrent = appliedVoltage / nominalOhms;
  const minCurrent = minV / maxOhms;
  const maxCurrent = maxV / minOhms;

  const nominalPower = (appliedVoltage * appliedVoltage) / nominalOhms;
  const minPower = (minV * minV) / maxOhms;
  const maxPower = (maxV * maxV) / minOhms;

  const reserve = Math.max(0, Math.min(95, powerReservePercent)) / 100;
  const allowedPowerWatts = ratedPowerWatts * (1 - reserve);

  return {
    minOhms,
    maxOhms,
    nominalCurrent,
    minCurrent,
    maxCurrent,
    nominalPower,
    minPower,
    maxPower,
    allowedPowerWatts,
    utilizationPercentNominal: (nominalPower / ratedPowerWatts) * 100,
    utilizationPercentWorstCase: (maxPower / ratedPowerWatts) * 100,
    withinRatedNominal: nominalPower <= ratedPowerWatts,
    withinRatedWorstCase: maxPower <= ratedPowerWatts,
    withinReserveWorstCase: maxPower <= allowedPowerWatts,
  };
}

export interface MonteCarloInput {
  nominalOhms: number;
  tolerancePercent: number;
  appliedVoltage: number;
  samples: number;
  distribution: MonteCarloDistribution;
  seed?: number;
  bins?: number;
}

export interface HistogramBin {
  from: number;
  to: number;
  count: number;
}

export interface MonteCarloResult {
  samples: number;
  distribution: MonteCarloDistribution;
  meanOhms: number;
  stdDevOhms: number;
  minOhms: number;
  maxOhms: number;
  p05Ohms: number;
  p95Ohms: number;
  meanPower: number;
  p95Power: number;
  maxPower: number;
  histogram: HistogramBin[];
}

/** Deterministic Mulberry32 PRNG for reproducible tests and simulations */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleOffset(distribution: MonteCarloDistribution, rng: () => number): number {
  if (distribution === 'uniform') {
    return rng() * 2 - 1;
  }
  if (distribution === 'triangular') {
    return rng() + rng() - 1;
  }
  // Normal truncated at ±3σ mapped into [-1, 1] (±tolerance = 3σ)
  const u1 = Math.max(rng(), 1e-12);
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(-1, Math.min(1, z / 3));
}

export function runMonteCarloSimulation(input: MonteCarloInput): MonteCarloResult | null {
  const {
    nominalOhms,
    tolerancePercent,
    appliedVoltage,
    samples,
    distribution,
    seed = 20261229,
    bins = 20,
  } = input;

  if (
    !Number.isFinite(nominalOhms) ||
    nominalOhms <= 0 ||
    !Number.isFinite(tolerancePercent) ||
    tolerancePercent < 0 ||
    !Number.isFinite(appliedVoltage) ||
    appliedVoltage < 0 ||
    samples < 10
  ) {
    return null;
  }

  const clampedSamples = Math.min(50_000, Math.floor(samples));
  const rng = createRng(seed);
  const tol = tolerancePercent / 100;

  const rValues = new Float64Array(clampedSamples);
  const pValues = new Float64Array(clampedSamples);

  let sumR = 0;
  let sumP = 0;
  let minR = Number.POSITIVE_INFINITY;
  let maxR = Number.NEGATIVE_INFINITY;
  let maxP = 0;

  for (let i = 0; i < clampedSamples; i++) {
    const r = nominalOhms * (1 + tol * sampleOffset(distribution, rng));
    const p = (appliedVoltage * appliedVoltage) / r;
    rValues[i] = r;
    pValues[i] = p;
    sumR += r;
    sumP += p;
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
    if (p > maxP) maxP = p;
  }

  const meanOhms = sumR / clampedSamples;
  const meanPower = sumP / clampedSamples;

  let varR = 0;
  for (let i = 0; i < clampedSamples; i++) {
    const d = rValues[i] - meanOhms;
    varR += d * d;
  }
  const stdDevOhms = Math.sqrt(varR / clampedSamples);

  rValues.sort();
  pValues.sort();

  const p05Ohms = rValues[Math.floor(clampedSamples * 0.05)];
  const p95Ohms = rValues[Math.min(clampedSamples - 1, Math.floor(clampedSamples * 0.95))];
  const p95Power = pValues[Math.min(clampedSamples - 1, Math.floor(clampedSamples * 0.95))];

  const binCount = Math.max(5, Math.min(40, Math.floor(bins)));
  const span = maxR - minR;
  const histogram: HistogramBin[] = [];

  if (span <= 0) {
    histogram.push({ from: minR, to: maxR, count: clampedSamples });
  } else {
    const width = span / binCount;
    for (let i = 0; i < binCount; i++) {
      histogram.push({
        from: minR + i * width,
        to: minR + (i + 1) * width,
        count: 0,
      });
    }
    for (let i = 0; i < clampedSamples; i++) {
      const idx = Math.min(binCount - 1, Math.floor((rValues[i] - minR) / width));
      histogram[idx].count++;
    }
  }

  return {
    samples: clampedSamples,
    distribution,
    meanOhms,
    stdDevOhms,
    minOhms: minR,
    maxOhms: maxR,
    p05Ohms,
    p95Ohms,
    meanPower,
    p95Power,
    maxPower: maxP,
    histogram,
  };
}
