import { describe, expect, it } from 'vitest';
import {
  decodeColorBands,
  encodeResistanceToBands,
  type ResistorColor,
} from '../core/colorCode';
import {
  E12_VALUES,
  E24_VALUES,
  E48_VALUES,
  E96_VALUES,
  findNearestInSeries,
} from '../core/eSeries';
import { parallelEquivalent, seriesEquivalent } from '../core/circuit';
import { optimizeResistors } from '../core/optimizer';
import { calculateLedResistor } from '../core/led';
import { evaluateDividerPair } from '../core/voltageDivider';
import { formatResistance, parseResistance } from '../core/units';

describe('extended textbook & edge-case verification', () => {
  const colorCases: Array<{ bands: ResistorColor[]; ohms: number; tol: number }> = [
    { bands: ['brown', 'black', 'black', 'gold'], ohms: 10, tol: 5 },
    { bands: ['brown', 'black', 'brown', 'gold'], ohms: 100, tol: 5 },
    { bands: ['orange', 'orange', 'brown', 'gold'], ohms: 330, tol: 5 },
    { bands: ['yellow', 'violet', 'brown', 'gold'], ohms: 470, tol: 5 },
    { bands: ['brown', 'black', 'red', 'gold'], ohms: 1000, tol: 5 },
    { bands: ['red', 'red', 'red', 'gold'], ohms: 2200, tol: 5 },
    { bands: ['orange', 'orange', 'red', 'gold'], ohms: 3300, tol: 5 },
    { bands: ['brown', 'black', 'orange', 'gold'], ohms: 10000, tol: 5 },
    { bands: ['brown', 'black', 'yellow', 'gold'], ohms: 100000, tol: 5 },
    { bands: ['brown', 'black', 'green', 'gold'], ohms: 1000000, tol: 5 },
    { bands: ['blue', 'grey', 'gold', 'gold'], ohms: 6.8, tol: 5 },
    { bands: ['brown', 'green', 'silver', 'silver'], ohms: 0.15, tol: 10 },
  ];

  it.each(colorCases)('decodes standard 4-band resistor $ohms Ω ±$tol%', ({ bands, ohms, tol }) => {
    const d = decodeColorBands(4, bands);
    expect(d).not.toBeNull();
    expect(d!.resistanceOhms).toBeCloseTo(ohms, 6);
    expect(d!.tolerancePercent).toBe(tol);

    const enc = encodeResistanceToBands(ohms, 4, tol);
    expect(enc?.bands).toEqual(bands);
  });

  it('matches IEC geometric spacing formula within rounding tolerance for E48 and E96', () => {
    E48_VALUES.forEach((val, idx) => {
      const ideal = Math.pow(10, idx / 48) * 100;
      expect(Math.abs(val - ideal)).toBeLessThanOrEqual(1);
    });
    E96_VALUES.forEach((val, idx) => {
      const ideal = Math.pow(10, idx / 96) * 100;
      expect(Math.abs(val - ideal)).toBeLessThanOrEqual(1);
    });
  });

  it('finds exact matches for every E12 and E24 base value at 1 kΩ decade', () => {
    for (const v of E12_VALUES) {
      expect(findNearestInSeries(v * 100, 'E12')?.exactMatch).toBe(true);
    }
    for (const v of E24_VALUES) {
      expect(findNearestInSeries(v * 100, 'E24')?.exactMatch).toBe(true);
    }
  });

  it('verifies parallel product-over-sum identity for 6 classic pairs', () => {
    const pairs: Array<[number, number, number]> = [
      [100, 100, 50],
      [300, 600, 200],
      [1000, 3000, 750],
      [4700, 4700, 2350],
      [10000, 10000, 5000],
      [200, 800, 160],
    ];
    for (const [a, b, expected] of pairs) {
      expect(parallelEquivalent([a, b])).toBeCloseTo(expected, 6);
    }
  });

  it('satisfies series additivity and parallel upper bound theorem', () => {
    const vals = [120, 330, 470, 1000];
    const rSer = seriesEquivalent(vals);
    const rPar = parallelEquivalent(vals);
    expect(rSer).toBe(1920);
    expect(rPar).toBeLessThan(Math.min(...vals));
  });

  it('checks optimizer synthesizes exact mixed value (1k + 2k||2k = 2k)', () => {
    const out = optimizeResistors({
      targetOhms: 2000,
      inventory: [
        { id: 'r1', ohms: 1000, quantity: 1 },
        { id: 'r2', ohms: 2000, quantity: 2 },
      ],
      maxComponents: 3,
      maxErrorPercent: 0.1,
      allowedTopologies: ['series', 'parallel', 'mixed'],
    });
    expect(out.solutions.some((s) => Math.abs(s.equivalentOhms - 2000) < 1e-6)).toBe(true);
  });

  it('verifies unit parse -> format round-trip for common bench values', () => {
    const items = ['100', '470', '1k', '4k7', '10k', '47k', '100k', '1M', '2M2'];
    for (const raw of items) {
      const ohms = parseResistance(raw);
      const formatted = formatResistance(ohms);
      expect(parseResistance(formatted)).toBeCloseTo(ohms, 3);
    }
  });

  it('verifies LED efficiency increases when driving more LEDs in series', () => {
    const one = calculateLedResistor({
      supplyVoltage: 12,
      forwardVoltage: 2,
      targetCurrentMa: 20,
      ledCount: 1,
      topology: 'series',
    });
    const four = calculateLedResistor({
      supplyVoltage: 12,
      forwardVoltage: 2,
      targetCurrentMa: 20,
      ledCount: 4,
      topology: 'series',
    });
    expect(four.efficiencyPercent).toBeGreaterThan(one.efficiencyPercent);
  });

  it('verifies voltage divider KVL consistency (V(R1) + V(R2) = Vin)', () => {
    const ev = evaluateDividerPair(15, 22_000, 10_000, 1);
    const vR1 = ev.quiescentCurrent * 22_000;
    const vR2 = ev.quiescentCurrent * 10_000;
    expect(vR1 + vR2).toBeCloseTo(15, 9);
    expect(ev.actualVoutUnloaded).toBeCloseTo(vR2, 9);
  });

  it('verifies optimizer handles zero and fractional ohm stock properly', () => {
    const res = optimizeResistors({
      targetOhms: 0.75,
      inventory: [
        { id: 'r0', ohms: 0, quantity: 5 },
        { id: 'r1', ohms: 0.5, quantity: 2 },
        { id: 'r2', ohms: 0.25, quantity: 2 },
      ],
      maxComponents: 2,
      maxErrorPercent: 1,
      allowedTopologies: ['series'],
    });
    expect(res.solutions[0].equivalentOhms).toBeCloseTo(0.75, 6);
  });
});
