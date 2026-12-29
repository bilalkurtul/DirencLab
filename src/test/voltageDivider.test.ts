import { describe, expect, it } from 'vitest';
import { designVoltageDivider, evaluateDividerPair } from '../core/voltageDivider';

describe('voltage divider designer', () => {
  it('evaluates ideal unloaded divider exactly', () => {
    const res = evaluateDividerPair(10, 10_000, 10_000, 1);
    expect(res.actualVoutUnloaded).toBeCloseTo(5, 9);
    expect(res.actualVoutLoaded).toBeCloseTo(5, 9);
    expect(res.quiescentCurrent).toBeCloseTo(0.0005, 9);
    expect(res.outputImpedance).toBeCloseTo(5000, 9);
    expect(res.loadDropPercent).toBe(0);
  });

  it('accounts for loading resistance sag accurately', () => {
    // R1=10k, R2=10k, RL=10k => R2||RL = 5k => Vout = 10 * 5 / 15 = 3.3333 V
    const res = evaluateDividerPair(10, 10_000, 10_000, 0, 10_000);
    expect(res.actualVoutUnloaded).toBeCloseTo(5, 6);
    expect(res.actualVoutLoaded).toBeCloseTo(10 / 3, 6);
    expect(res.loadDropPercent).toBeCloseTo(33.333, 2);
  });

  it('computes worst-case tolerance bounds correctly', () => {
    const res = evaluateDividerPair(10, 10_000, 10_000, 5);
    expect(res.minVoutWorstCase).toBeCloseTo(10 * (9500 / (10500 + 9500)), 6);
    expect(res.maxVoutWorstCase).toBeCloseTo(10 * (10500 / (9500 + 10500)), 6);
  });

  it('designs accurate E24/E96 pairs for 5V -> 3.3V', () => {
    const pairs = designVoltageDivider({
      vin: 5,
      targetVout: 3.3,
      series: 'E96',
      tolerancePercent: 1,
      minOhms: 1000,
      maxOhms: 100_000,
    });
    expect(pairs.length).toBeGreaterThan(0);
    expect(pairs[0].absErrorPercent).toBeLessThan(0.5);
  });

  it('returns empty array on invalid target output range', () => {
    expect(
      designVoltageDivider({ vin: 5, targetVout: 5, series: 'E24', tolerancePercent: 1 }),
    ).toHaveLength(0);
    expect(
      designVoltageDivider({ vin: 5, targetVout: 0, series: 'E24', tolerancePercent: 1 }),
    ).toHaveLength(0);
    expect(
      designVoltageDivider({ vin: 5, targetVout: 6, series: 'E24', tolerancePercent: 1 }),
    ).toHaveLength(0);
  });
});
