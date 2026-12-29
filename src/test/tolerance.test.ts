import { describe, expect, it } from 'vitest';
import {
  analyzeToleranceAndPower,
  runMonteCarloSimulation,
} from '../core/tolerance';

describe('tolerance, power reserve, and Monte Carlo analysis', () => {
  it('computes worst-case bounds including voltage tolerance', () => {
    const res = analyzeToleranceAndPower({
      nominalOhms: 100,
      tolerancePercent: 10,
      appliedVoltage: 5,
      ratedPowerWatts: 0.5,
      powerReservePercent: 50,
      voltageTolerancePercent: 10,
    })!;
    expect(res.minOhms).toBeCloseTo(90, 6);
    expect(res.maxOhms).toBeCloseTo(110, 6);
    // Max power = (5.5)^2 / 90 = 0.33611 W
    expect(res.maxPower).toBeCloseTo((5.5 * 5.5) / 90, 6);
    expect(res.allowedPowerWatts).toBeCloseTo(0.25, 6);
    expect(res.withinRatedNominal).toBe(true);
    expect(res.withinRatedWorstCase).toBe(true);
    expect(res.withinReserveWorstCase).toBe(false);
  });

  it('detects rated power exceedance', () => {
    const res = analyzeToleranceAndPower({
      nominalOhms: 10,
      tolerancePercent: 5,
      appliedVoltage: 5,
      ratedPowerWatts: 1,
      powerReservePercent: 50,
    })!;
    expect(res.withinRatedNominal).toBe(false);
    expect(res.withinRatedWorstCase).toBe(false);
  });

  it('runs reproducible seeded Monte Carlo simulations within tolerance limits', () => {
    const run1 = runMonteCarloSimulation({
      nominalOhms: 1000,
      tolerancePercent: 5,
      appliedVoltage: 5,
      samples: 4000,
      distribution: 'normal',
      seed: 42,
      bins: 15,
    })!;
    const run2 = runMonteCarloSimulation({
      nominalOhms: 1000,
      tolerancePercent: 5,
      appliedVoltage: 5,
      samples: 4000,
      distribution: 'normal',
      seed: 42,
      bins: 15,
    })!;

    expect(run1.meanOhms).toBe(run2.meanOhms);
    expect(run1.minOhms).toBeGreaterThanOrEqual(950);
    expect(run1.maxOhms).toBeLessThanOrEqual(1050);
    expect(run1.meanOhms).toBeGreaterThan(995);
    expect(run1.meanOhms).toBeLessThan(1005);
    expect(run1.histogram.reduce((a, b) => a + b.count, 0)).toBe(4000);
  });

  it('shows tighter std dev for normal/triangular than uniform distribution', () => {
    const u = runMonteCarloSimulation({
      nominalOhms: 1000, tolerancePercent: 10, appliedVoltage: 5, samples: 10_000, distribution: 'uniform', seed: 7,
    })!;
    const tr = runMonteCarloSimulation({
      nominalOhms: 1000, tolerancePercent: 10, appliedVoltage: 5, samples: 10_000, distribution: 'triangular', seed: 7,
    })!;
    const n = runMonteCarloSimulation({
      nominalOhms: 1000, tolerancePercent: 10, appliedVoltage: 5, samples: 10_000, distribution: 'normal', seed: 7,
    })!;
    expect(tr.stdDevOhms).toBeLessThan(u.stdDevOhms);
    expect(n.stdDevOhms).toBeLessThan(u.stdDevOhms);
  });

  it('rejects invalid tolerance inputs', () => {
    expect(
      analyzeToleranceAndPower({
        nominalOhms: 0,
        tolerancePercent: 5,
        appliedVoltage: 5,
        ratedPowerWatts: 0.25,
        powerReservePercent: 50,
      }),
    ).toBeNull();
  });
});
