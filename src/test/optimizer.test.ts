import { describe, expect, it } from 'vitest';
import {
  type OptimizerInventoryItem,
  optimizeResistors,
} from '../core/optimizer';

/**
 * Independent exhaustive brute-force reference for up to 3 resistors.
 * Used strictly to validate that our pruned DP optimizer never misses the true optimum
 * on small search spaces.
 */
function bruteForceBestOhms(
  target: number,
  stock: Array<{ ohms: number; qty: number }>,
  maxComponents: number,
  allowSeries: boolean,
  allowParallel: boolean,
  allowMixed: boolean,
): { ohms: number; absErrPct: number } {
  const pool: number[] = [];
  for (const item of stock) {
    for (let i = 0; i < Math.min(item.qty, maxComponents); i++) {
      pool.push(item.ohms);
    }
  }

  let bestOhms = Number.NaN;
  let bestErr = Number.POSITIVE_INFINITY;

  const check = (r: number) => {
    const err = Math.abs((r - target) / target) * 100;
    if (err < bestErr - 1e-12) {
      bestErr = err;
      bestOhms = r;
    }
  };

  const par = (a: number, b: number) => (a * b) / (a + b);

  // 1 resistor
  for (let i = 0; i < pool.length; i++) {
    check(pool[i]);
  }
  if (maxComponents < 2) return { ohms: bestOhms, absErrPct: bestErr };

  // 2 resistors
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      if (allowSeries || allowMixed) check(pool[i] + pool[j]);
      if (allowParallel || allowMixed) check(par(pool[i], pool[j]));
    }
  }
  if (maxComponents < 3) return { ohms: bestOhms, absErrPct: bestErr };

  // 3 resistors
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      for (let k = j + 1; k < pool.length; k++) {
        const a = pool[i];
        const b = pool[j];
        const c = pool[k];
        if (allowSeries || allowMixed) check(a + b + c);
        if (allowParallel || allowMixed) check(1 / (1 / a + 1 / b + 1 / c));
        if (allowMixed) {
          check(a + par(b, c));
          check(b + par(a, c));
          check(c + par(a, b));
          check(par(a, b + c));
          check(par(b, a + c));
          check(par(c, a + b));
        }
      }
    }
  }

  return { ohms: bestOhms, absErrPct: bestErr };
}

describe('smart stock-aware resistor optimizer', () => {
  it('matches exhaustive brute-force reference on small mixed search spaces', () => {
    const rawStock = [
      { ohms: 100, qty: 2 },
      { ohms: 220, qty: 2 },
      { ohms: 330, qty: 1 },
      { ohms: 470, qty: 2 },
      { ohms: 1000, qty: 2 },
    ];
    const inventory: OptimizerInventoryItem[] = rawStock.map((s, idx) => ({
      id: `s${idx}`,
      ohms: s.ohms,
      quantity: s.qty,
      powerWatts: 0.25,
    }));

    const targets = [320, 500, 610, 825, 1340, 275];
    for (const target of targets) {
      const bf = bruteForceBestOhms(target, rawStock, 3, true, true, true);
      const opt = optimizeResistors({
        targetOhms: target,
        inventory,
        maxComponents: 3,
        maxErrorPercent: Math.max(5, bf.absErrPct + 1),
        allowedTopologies: ['series', 'parallel', 'mixed'],
      });
      expect(opt.exhaustive).toBe(true);
      expect(opt.solutions.length).toBeGreaterThan(0);
      expect(opt.solutions[0].absErrorPercent).toBeCloseTo(bf.absErrPct, 5);
    }
  });

  it('strictly obeys stock quantity limits', () => {
    const inventory: OptimizerInventoryItem[] = [
      { id: 'only1', ohms: 1000, quantity: 1 },
    ];
    const res = optimizeResistors({
      targetOhms: 2000,
      inventory,
      maxComponents: 3,
      maxErrorPercent: 5,
      allowedTopologies: ['series'],
    });
    expect(res.solutions).toHaveLength(0);
    expect(res.exhaustive).toBe(true);
  });

  it('finds exact 2-resistor parallel match when stock has 2 pieces', () => {
    const inventory: OptimizerInventoryItem[] = [
      { id: 'a', ohms: 1000, quantity: 2 },
    ];
    const res = optimizeResistors({
      targetOhms: 500,
      inventory,
      maxComponents: 2,
      maxErrorPercent: 1,
      allowedTopologies: ['parallel'],
    });
    expect(res.solutions[0].equivalentOhms).toBeCloseTo(500, 6);
    expect(res.solutions[0].topology).toBe('parallel');
    expect(res.solutions[0].componentCount).toBe(2);
  });

  it('filters topologies accurately (series-only, parallel-only)', () => {
    const inventory: OptimizerInventoryItem[] = [
      { id: 'a', ohms: 1000, quantity: 2 },
      { id: 'b', ohms: 2200, quantity: 2 },
    ];

    const seriesOnly = optimizeResistors({
      targetOhms: 1100,
      inventory,
      maxComponents: 3,
      maxErrorPercent: 10,
      allowedTopologies: ['series'],
    });
    expect(seriesOnly.solutions.every((s) => s.topology === 'single' || s.topology === 'series')).toBe(true);

    const parallelOnly = optimizeResistors({
      targetOhms: 1100,
      inventory,
      maxComponents: 3,
      maxErrorPercent: 10,
      allowedTopologies: ['parallel'],
    });
    expect(parallelOnly.solutions.every((s) => s.topology === 'single' || s.topology === 'parallel')).toBe(true);
  });

  it('flags power suitability when applied voltage exceeds derated rating', () => {
    const inventory: OptimizerInventoryItem[] = [
      { id: 'a', ohms: 100, quantity: 2, powerWatts: 0.25 },
    ];
    // At 10V across 100Ω: P = 1W (far exceeds 0.25W). Across 200Ω series: Ptotal = 0.5W (0.25W each, still exceeds 50% reserve).
    const res = optimizeResistors({
      targetOhms: 100,
      inventory,
      maxComponents: 1,
      maxErrorPercent: 1,
      allowedTopologies: ['series'],
      appliedVoltage: 10,
      powerReservePercent: 50,
    });
    expect(res.solutions[0].powerSuitable).toBe(false);
    expect(res.solutions[0].maxComponentPowerWatts).toBeCloseTo(1, 6);
  });

  it('reports exhaustive=false honestly when search budget is capped', () => {
    const inventory: OptimizerInventoryItem[] = Array.from({ length: 12 }, (_, i) => ({
      id: `r${i}`,
      ohms: (i + 1) * 100,
      quantity: 3,
    }));
    const res = optimizeResistors({
      targetOhms: 1555,
      inventory,
      maxComponents: 4,
      maxErrorPercent: 5,
      allowedTopologies: ['series', 'parallel', 'mixed'],
      searchBudget: { maxNodesEvaluated: 50, maxStatesPerLevel: 20 },
    });
    expect(res.exhaustive).toBe(false);
    expect(res.stopReason).not.toBe('complete');
  });

  it('handles empty inventory and invalid targets cleanly', () => {
    expect(
      optimizeResistors({
        targetOhms: 1000,
        inventory: [],
        maxComponents: 3,
        maxErrorPercent: 5,
        allowedTopologies: ['series'],
      }).solutions,
    ).toHaveLength(0);

    expect(
      optimizeResistors({
        targetOhms: -100,
        inventory: [{ id: 'a', ohms: 100, quantity: 1 }],
        maxComponents: 2,
        maxErrorPercent: 5,
        allowedTopologies: ['series'],
      }).solutions,
    ).toHaveLength(0);
  });

  it('prefers single component over multi-component on equal zero error', () => {
    const inventory: OptimizerInventoryItem[] = [
      { id: 'a', ohms: 1000, quantity: 3 },
      { id: 'b', ohms: 2000, quantity: 3 },
    ];
    const res = optimizeResistors({
      targetOhms: 1000,
      inventory,
      maxComponents: 2,
      maxErrorPercent: 1,
      allowedTopologies: ['series', 'parallel'],
    });
    expect(res.solutions[0].topology).toBe('single');
    expect(res.solutions[0].componentCount).toBe(1);
  });
});
