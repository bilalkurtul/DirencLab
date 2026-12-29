import { describe, expect, it } from 'vitest';
import {
  type CircuitNode,
  computeEquivalentResistance,
  countResistors,
  evaluateCircuit,
  parallelEquivalent,
  seriesEquivalent,
  validateCircuit,
} from '../core/circuit';

describe('series, parallel, and mixed circuit analyzer', () => {
  it('computes series equivalent resistance accurately', () => {
    expect(seriesEquivalent([100, 220, 470])).toBe(790);
    expect(seriesEquivalent([1000, 0, 2200])).toBe(3200);
  });

  it('computes parallel equivalent resistance accurately', () => {
    expect(parallelEquivalent([1000, 1000])).toBeCloseTo(500, 9);
    expect(parallelEquivalent([100, 200, 200])).toBeCloseTo(50, 9);
    expect(parallelEquivalent([1000, 0, 2200])).toBe(0);
  });

  it('rejects empty, negative, and NaN resistances', () => {
    expect(Number.isNaN(seriesEquivalent([]))).toBe(true);
    expect(Number.isNaN(seriesEquivalent([100, -10]))).toBe(true);
    expect(Number.isNaN(parallelEquivalent([100, Number.NaN]))).toBe(true);
  });

  it('evaluates a mixed series-parallel circuit and conserves power and voltage', () => {
    const circuit: CircuitNode = {
      type: 'series',
      id: 'root',
      children: [
        { type: 'resistor', id: 'r1', label: 'R1', ohms: 100 },
        {
          type: 'parallel',
          id: 'p1',
          children: [
            { type: 'resistor', id: 'r2', label: 'R2', ohms: 200 },
            { type: 'resistor', id: 'r3', label: 'R3', ohms: 200 },
          ],
        },
      ],
    };

    const res = evaluateCircuit(circuit, 10)!;
    expect(res).not.toBeNull();
    expect(res.equivalentOhms).toBeCloseTo(200, 9);
    expect(res.totalCurrent).toBeCloseTo(0.05, 9);
    expect(res.totalPower).toBeCloseTo(0.5, 9);
    expect(countResistors(circuit)).toBe(3);

    const r1 = res.resistors.find((x) => x.id === 'r1')!;
    const r2 = res.resistors.find((x) => x.id === 'r2')!;
    const r3 = res.resistors.find((x) => x.id === 'r3')!;
    expect(r1.voltage).toBeCloseTo(5, 9);
    expect(r2.voltage).toBeCloseTo(5, 9);
    expect(r3.current).toBeCloseTo(0.025, 9);

    const sumPower = res.resistors.reduce((acc, r) => acc + r.power, 0);
    expect(sumPower).toBeCloseTo(res.totalPower, 9);

    const sumShare = res.resistors.reduce((acc, r) => acc + r.powerSharePercent, 0);
    expect(sumShare).toBeCloseTo(100, 6);
  });

  it('handles nested 3-level mixed networks', () => {
    // (100 + (300 || 600)) || 300 = (100 + 200) || 300 = 150 Ω
    const nested: CircuitNode = {
      type: 'parallel',
      id: 'root',
      children: [
        {
          type: 'series',
          id: 's1',
          children: [
            { type: 'resistor', id: 'r1', label: 'R1', ohms: 100 },
            {
              type: 'parallel',
              id: 'p1',
              children: [
                { type: 'resistor', id: 'r2', label: 'R2', ohms: 300 },
                { type: 'resistor', id: 'r3', label: 'R3', ohms: 600 },
              ],
            },
          ],
        },
        { type: 'resistor', id: 'r4', label: 'R4', ohms: 300 },
      ],
    };

    expect(computeEquivalentResistance(nested)).toBeCloseTo(150, 9);
  });

  it('flags short circuits with 0 Ω path without crashing', () => {
    const shorted: CircuitNode = {
      type: 'parallel',
      id: 'p',
      children: [
        { type: 'resistor', id: 'r1', label: 'R1', ohms: 0 },
        { type: 'resistor', id: 'r2', label: 'R2', ohms: 1000 },
      ],
    };
    const res = evaluateCircuit(shorted, 5)!;
    expect(res.shortCircuit).toBe(true);
    expect(res.equivalentOhms).toBe(0);
    expect(res.totalCurrent).toBe(Number.POSITIVE_INFINITY);
  });

  it('validates empty groups, negative resistors, and negative voltage', () => {
    const empty: CircuitNode = { type: 'series', id: 's', children: [] };
    expect(validateCircuit(empty, 5).some((e) => e.code === 'EMPTY_GROUP')).toBe(true);

    const neg: CircuitNode = { type: 'resistor', id: 'r', label: 'R1', ohms: -50 };
    expect(validateCircuit(neg, 5).some((e) => e.code === 'NEGATIVE_RESISTANCE')).toBe(true);
    expect(validateCircuit({ type: 'resistor', id: 'r', label: 'R1', ohms: 100 }, -5).some((e) => e.code === 'INVALID_VOLTAGE')).toBe(true);
  });
});
