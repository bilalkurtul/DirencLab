import { type ESeriesName, findNearestInSeries } from './eSeries';

export type LedTopology = 'series' | 'parallel';

export interface LedPreset {
  id: string;
  labelTr: string;
  labelEn: string;
  typicalVf: number;
  typicalIfMa: number;
  colorHex: string;
}

/**
 * Typical starting presets only; real Vf varies by manufacturer, bin, temperature, and current.
 * All values remain fully editable in the UI.
 */
export const LED_PRESETS: readonly LedPreset[] = [
  { id: 'red', labelTr: 'Kırmızı (tipik)', labelEn: 'Red (typical)', typicalVf: 2.0, typicalIfMa: 20, colorHex: '#EF4444' },
  { id: 'yellow', labelTr: 'Sarı (tipik)', labelEn: 'Yellow (typical)', typicalVf: 2.1, typicalIfMa: 20, colorHex: '#EAB308' },
  { id: 'green', labelTr: 'Yeşil (tipik)', labelEn: 'Green (typical)', typicalVf: 2.2, typicalIfMa: 20, colorHex: '#22C55E' },
  { id: 'blue', labelTr: 'Mavi (tipik)', labelEn: 'Blue (typical)', typicalVf: 3.1, typicalIfMa: 20, colorHex: '#3B82F6' },
  { id: 'white', labelTr: 'Beyaz (tipik)', labelEn: 'White (typical)', typicalVf: 3.2, typicalIfMa: 20, colorHex: '#E2E8F0' },
  { id: 'ir', labelTr: 'Kızılötesi IR (tipik)', labelEn: 'Infrared IR (typical)', typicalVf: 1.3, typicalIfMa: 20, colorHex: '#991B1B' },
];

export const STANDARD_POWER_RATINGS_W: readonly number[] = [0.125, 0.25, 0.5, 1, 2, 3, 5, 10];

export interface LedCalculationInput {
  supplyVoltage: number;
  forwardVoltage: number;
  targetCurrentMa: number;
  ledCount: number;
  topology: LedTopology;
  series?: ESeriesName;
  powerSafetyFactor?: number; // default 2x (50% derating)
}

export interface LedCalculationResult {
  valid: boolean;
  errorCode?: 'INVALID_INPUT' | 'INSUFFICIENT_SUPPLY_VOLTAGE';
  voltageDropOnResistor: number;
  totalCurrentMa: number;
  idealOhms: number;
  recommendedOhms: number;
  recommendedPowerWatts: number;
  actualCurrentMa: number;
  actualResistorPowerWatts: number;
  actualLedPowerWatts: number;
  totalPowerWatts: number;
  efficiencyPercent: number;
  recommendedStandardRatingWatts: number;
  parallelMismatchWarning: boolean;
}

export function recommendPowerRating(dissipatedWatts: number, safetyFactor = 2): number {
  const required = Math.max(0, dissipatedWatts) * Math.max(1, safetyFactor);
  for (const rating of STANDARD_POWER_RATINGS_W) {
    if (rating >= required) return rating;
  }
  return Math.ceil(required);
}

export function calculateLedResistor(input: LedCalculationInput): LedCalculationResult {
  const {
    supplyVoltage,
    forwardVoltage,
    targetCurrentMa,
    ledCount,
    topology,
    series = 'E24',
    powerSafetyFactor = 2,
  } = input;

  if (
    !Number.isFinite(supplyVoltage) ||
    !Number.isFinite(forwardVoltage) ||
    !Number.isFinite(targetCurrentMa) ||
    !Number.isFinite(ledCount) ||
    supplyVoltage <= 0 ||
    forwardVoltage <= 0 ||
    targetCurrentMa <= 0 ||
    ledCount < 1
  ) {
    return {
      valid: false,
      errorCode: 'INVALID_INPUT',
      voltageDropOnResistor: 0,
      totalCurrentMa: 0,
      idealOhms: 0,
      recommendedOhms: 0,
      recommendedPowerWatts: 0,
      actualCurrentMa: 0,
      actualResistorPowerWatts: 0,
      actualLedPowerWatts: 0,
      totalPowerWatts: 0,
      efficiencyPercent: 0,
      recommendedStandardRatingWatts: 0.25,
      parallelMismatchWarning: false,
    };
  }

  const count = Math.floor(ledCount);
  const totalVf = topology === 'series' ? forwardVoltage * count : forwardVoltage;
  const voltageDrop = supplyVoltage - totalVf;

  if (voltageDrop <= 0) {
    return {
      valid: false,
      errorCode: 'INSUFFICIENT_SUPPLY_VOLTAGE',
      voltageDropOnResistor: voltageDrop,
      totalCurrentMa: 0,
      idealOhms: 0,
      recommendedOhms: 0,
      recommendedPowerWatts: 0,
      actualCurrentMa: 0,
      actualResistorPowerWatts: 0,
      actualLedPowerWatts: 0,
      totalPowerWatts: 0,
      efficiencyPercent: 0,
      recommendedStandardRatingWatts: 0.25,
      parallelMismatchWarning: topology === 'parallel' && count > 1,
    };
  }

  const totalCurrentA = topology === 'series' ? targetCurrentMa / 1000 : (targetCurrentMa * count) / 1000;
  const idealOhms = voltageDrop / totalCurrentA;
  const nearest = findNearestInSeries(idealOhms, series);
  // Choose upper standard value to avoid exceeding target LED current unless exact
  const recommendedOhms = nearest ? (nearest.exactMatch ? nearest.closest : nearest.upper) : idealOhms;

  const actualCurrentA = voltageDrop / recommendedOhms;
  const actualResistorPowerWatts = voltageDrop * actualCurrentA;
  const actualLedPowerWatts = totalVf * actualCurrentA;
  const totalPowerWatts = supplyVoltage * actualCurrentA;
  const efficiencyPercent = totalPowerWatts > 0 ? (actualLedPowerWatts / totalPowerWatts) * 100 : 0;

  return {
    valid: true,
    voltageDropOnResistor: voltageDrop,
    totalCurrentMa: totalCurrentA * 1000,
    idealOhms,
    recommendedOhms,
    recommendedPowerWatts: voltageDrop * totalCurrentA,
    actualCurrentMa: actualCurrentA * 1000,
    actualResistorPowerWatts,
    actualLedPowerWatts,
    totalPowerWatts,
    efficiencyPercent,
    recommendedStandardRatingWatts: recommendPowerRating(actualResistorPowerWatts, powerSafetyFactor),
    parallelMismatchWarning: topology === 'parallel' && count > 1,
  };
}
