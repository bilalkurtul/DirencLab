/**
 * Auxiliary engineering calculators:
 * - Ohm's law & electrical power solver
 * - Pull-up / Pull-down sizing helper
 * - RC time constant (tau, 5*tau, rise time)
 * - 1st-order RC filter cutoff frequency (-3 dB)
 * - Current sensing via shunt resistor
 */

export interface OhmsLawInput {
  voltage?: number;
  current?: number;
  resistance?: number;
  power?: number;
}

export interface OhmsLawResult {
  voltage: number;
  current: number;
  resistance: number;
  power: number;
  formulaUsed: string;
}

export function solveOhmsLaw(input: OhmsLawInput): OhmsLawResult | null {
  const { voltage: v, current: i, resistance: r, power: p } = input;
  const has = (x: number | undefined): x is number => x !== undefined && Number.isFinite(x) && x > 0;

  if (has(v) && has(r)) {
    const current = v / r;
    return { voltage: v, current, resistance: r, power: v * current, formulaUsed: 'I = V / R, P = V² / R' };
  }
  if (has(v) && has(i)) {
    const resistance = v / i;
    return { voltage: v, current: i, resistance, power: v * i, formulaUsed: 'R = V / I, P = V · I' };
  }
  if (has(i) && has(r)) {
    const voltage = i * r;
    return { voltage, current: i, resistance: r, power: i * i * r, formulaUsed: 'V = I · R, P = I² · R' };
  }
  if (has(p) && has(v)) {
    const current = p / v;
    return { voltage: v, current, resistance: (v * v) / p, power: p, formulaUsed: 'I = P / V, R = V² / P' };
  }
  if (has(p) && has(i)) {
    const voltage = p / i;
    return { voltage, current: i, resistance: p / (i * i), power: p, formulaUsed: 'V = P / I, R = P / I²' };
  }
  if (has(p) && has(r)) {
    const voltage = Math.sqrt(p * r);
    const current = Math.sqrt(p / r);
    return { voltage, current, resistance: r, power: p, formulaUsed: 'V = √(P·R), I = √(P/R)' };
  }
  return null;
}

export interface PullResistorInput {
  supplyVoltage: number;
  leakageCurrentUa: number;
  thresholdVoltage: number; // Vih_min for pull-up drop check, or Vil_max for pull-down
  maxRiseTimeNs?: number;
  busCapacitancePf?: number;
}

export interface PullResistorResult {
  maxOhmsByLeakage: number;
  maxOhmsByRiseTime?: number;
  suggestedUpperBoundOhms: number;
  activeCurrentMa: number;
  activePowerMw: number;
}

export function calculatePullResistor(input: PullResistorInput): PullResistorResult | null {
  const { supplyVoltage, leakageCurrentUa, thresholdVoltage, maxRiseTimeNs, busCapacitancePf } = input;
  if (
    !Number.isFinite(supplyVoltage) ||
    supplyVoltage <= 0 ||
    !Number.isFinite(leakageCurrentUa) ||
    leakageCurrentUa <= 0 ||
    !Number.isFinite(thresholdVoltage) ||
    thresholdVoltage <= 0 ||
    thresholdVoltage >= supplyVoltage
  ) {
    return null;
  }

  // Allowable voltage drop across the pull resistor
  const allowableDrop = supplyVoltage - thresholdVoltage;
  const leakageA = leakageCurrentUa * 1e-6;
  const maxOhmsByLeakage = allowableDrop / leakageA;

  // I2C-style 10% -> 90% RC approximation: t_r ≈ 0.8473 * R * C (for 0.3 to 0.7 Vdd)
  let maxOhmsByRiseTime: number | undefined;
  if (
    maxRiseTimeNs !== undefined &&
    busCapacitancePf !== undefined &&
    Number.isFinite(maxRiseTimeNs) &&
    Number.isFinite(busCapacitancePf) &&
    maxRiseTimeNs > 0 &&
    busCapacitancePf > 0
  ) {
    maxOhmsByRiseTime = (maxRiseTimeNs * 1e-9) / (0.8473 * busCapacitancePf * 1e-12);
  }

  const suggestedUpperBoundOhms =
    maxOhmsByRiseTime !== undefined
      ? Math.min(maxOhmsByLeakage, maxOhmsByRiseTime)
      : maxOhmsByLeakage;

  const activeCurrentMa = (supplyVoltage / suggestedUpperBoundOhms) * 1000;
  const activePowerMw = supplyVoltage * activeCurrentMa;

  return {
    maxOhmsByLeakage,
    maxOhmsByRiseTime,
    suggestedUpperBoundOhms,
    activeCurrentMa,
    activePowerMw,
  };
}

export interface RcCalculationResult {
  tauSeconds: number;
  fiveTauSeconds: number;
  riseTime10To90Seconds: number; // ln(9) * RC ≈ 2.1972 * RC
  cutoffFrequencyHz: number; // 1 / (2 * pi * R * C)
  reactanceAtCutoffOhms: number;
}

export function calculateRc(resistanceOhms: number, capacitanceFarads: number): RcCalculationResult | null {
  if (
    !Number.isFinite(resistanceOhms) ||
    resistanceOhms <= 0 ||
    !Number.isFinite(capacitanceFarads) ||
    capacitanceFarads <= 0
  ) {
    return null;
  }

  const tau = resistanceOhms * capacitanceFarads;
  const fc = 1 / (2 * Math.PI * tau);

  return {
    tauSeconds: tau,
    fiveTauSeconds: 5 * tau,
    riseTime10To90Seconds: Math.LN2 * 0 + Math.log(9) * tau,
    cutoffFrequencyHz: fc,
    reactanceAtCutoffOhms: 1 / (2 * Math.PI * fc * capacitanceFarads),
  };
}

export function calculateRcResistanceForCutoff(
  cutoffFrequencyHz: number,
  capacitanceFarads: number,
): number | null {
  if (
    !Number.isFinite(cutoffFrequencyHz) ||
    cutoffFrequencyHz <= 0 ||
    !Number.isFinite(capacitanceFarads) ||
    capacitanceFarads <= 0
  ) {
    return null;
  }
  return 1 / (2 * Math.PI * cutoffFrequencyHz * capacitanceFarads);
}

export interface ShuntInput {
  maxCurrentAmps: number;
  maxVoltageDropMv: number;
}

export interface ShuntResult {
  shuntOhms: number;
  powerWatts: number;
  recommendedRatingWatts: number;
  senseVoltageAtHalfLoadMv: number;
  voltsPerAmp: number;
}

export function calculateShuntResistor(input: ShuntInput): ShuntResult | null {
  const { maxCurrentAmps, maxVoltageDropMv } = input;
  if (
    !Number.isFinite(maxCurrentAmps) ||
    maxCurrentAmps <= 0 ||
    !Number.isFinite(maxVoltageDropMv) ||
    maxVoltageDropMv <= 0
  ) {
    return null;
  }
  const vDrop = maxVoltageDropMv / 1000;
  const shuntOhms = vDrop / maxCurrentAmps;
  const powerWatts = maxCurrentAmps * vDrop;

  const stdRatings = [0.125, 0.25, 0.5, 1, 2, 3, 5, 10, 25, 50];
  const recommendedRatingWatts =
    stdRatings.find((r) => r >= powerWatts * 2) ?? Math.ceil(powerWatts * 2);

  return {
    shuntOhms,
    powerWatts,
    recommendedRatingWatts,
    senseVoltageAtHalfLoadMv: maxVoltageDropMv / 2,
    voltsPerAmp: shuntOhms,
  };
}

export function measureCurrentFromShunt(measuredVoltageMv: number, shuntOhms: number): {
  currentAmps: number;
  powerWatts: number;
} | null {
  if (
    !Number.isFinite(measuredVoltageMv) ||
    !Number.isFinite(shuntOhms) ||
    shuntOhms <= 0
  ) {
    return null;
  }
  const v = measuredVoltageMv / 1000;
  const currentAmps = v / shuntOhms;
  return {
    currentAmps,
    powerWatts: currentAmps * v,
  };
}
