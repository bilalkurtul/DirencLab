import { describe, expect, it } from 'vitest';
import {
  calculatePullResistor,
  calculateRc,
  calculateRcResistanceForCutoff,
  calculateShuntResistor,
  measureCurrentFromShunt,
  solveOhmsLaw,
} from '../core/extraTools';

describe('auxiliary engineering tools', () => {
  it("solves Ohm's law for all 6 valid input pairs", () => {
    expect(solveOhmsLaw({ voltage: 12, resistance: 1000 })?.current).toBeCloseTo(0.012, 9);
    expect(solveOhmsLaw({ voltage: 12, current: 0.012 })?.resistance).toBeCloseTo(1000, 9);
    expect(solveOhmsLaw({ current: 0.012, resistance: 1000 })?.power).toBeCloseTo(0.144, 9);
    expect(solveOhmsLaw({ power: 2, voltage: 10 })?.resistance).toBeCloseTo(50, 9);
    expect(solveOhmsLaw({ power: 2, current: 0.5 })?.voltage).toBeCloseTo(4, 9);
    expect(solveOhmsLaw({ power: 1, resistance: 100 })?.current).toBeCloseTo(0.1, 9);
    expect(solveOhmsLaw({ voltage: 5 })).toBeNull();
  });

  it('calculates pull-up resistor bounds from leakage and rise time', () => {
    const res = calculatePullResistor({
      supplyVoltage: 3.3,
      leakageCurrentUa: 5,
      thresholdVoltage: 2.3,
      maxRiseTimeNs: 300,
      busCapacitancePf: 100,
    })!;
    expect(res.maxOhmsByLeakage).toBeCloseTo(200_000, 3);
    expect(res.maxOhmsByRiseTime).toBeCloseTo(300e-9 / (0.8473 * 100e-12), 1);
    expect(res.suggestedUpperBoundOhms).toBeCloseTo(res.maxOhmsByRiseTime!, 1);
  });

  it('calculates RC time constant and filter cutoff frequency', () => {
    const res = calculateRc(10_000, 100e-9)!;
    expect(res.tauSeconds).toBeCloseTo(0.001, 9);
    expect(res.fiveTauSeconds).toBeCloseTo(0.005, 9);
    expect(res.cutoffFrequencyHz).toBeCloseTo(159.1549, 3);
    expect(res.riseTime10To90Seconds).toBeCloseTo(Math.log(9) * 0.001, 7);

    const solvedR = calculateRcResistanceForCutoff(res.cutoffFrequencyHz, 100e-9)!;
    expect(solvedR).toBeCloseTo(10_000, 3);
  });

  it('sizes shunt resistors and measures current from mV drop', () => {
    const shunt = calculateShuntResistor({ maxCurrentAmps: 10, maxVoltageDropMv: 100 })!;
    expect(shunt.shuntOhms).toBeCloseTo(0.01, 9);
    expect(shunt.powerWatts).toBeCloseTo(1, 9);
    expect(shunt.recommendedRatingWatts).toBe(2);

    const meas = measureCurrentFromShunt(25, 0.01)!;
    expect(meas.currentAmps).toBeCloseTo(2.5, 9);
  });
});
