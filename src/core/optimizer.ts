import {
  type CircuitNode,
  computeEquivalentResistance,
  evaluateCircuit,
  formatCircuitExpression,
  formatCircuitTopologyKey,
} from './circuit';
import { formatResistanceCompact } from './units';

export type AllowedTopology = 'series' | 'parallel' | 'mixed';

export interface OptimizerInventoryItem {
  id: string;
  ohms: number;
  quantity: number;
  powerWatts?: number;
  tolerancePercent?: number;
}

export interface OptimizerOptions {
  targetOhms: number;
  inventory: OptimizerInventoryItem[];
  maxComponents: number;
  maxErrorPercent: number;
  allowedTopologies: AllowedTopology[];
  maxResults?: number;
  appliedVoltage?: number;
  powerReservePercent?: number; // e.g. 50 means max 50% of rated power should be used
  searchBudget?: {
    maxStatesPerLevel?: number;
    maxNodesEvaluated?: number;
    maxTimeMs?: number;
  };
}

export interface OptimizerSolution {
  id: string;
  topology: 'single' | 'series' | 'parallel' | 'mixed';
  node: CircuitNode;
  expression: string;
  topologyKey: string;
  equivalentOhms: number;
  errorOhms: number;
  errorPercent: number;
  absErrorPercent: number;
  componentCount: number;
  usedComponents: Array<{
    ohms: number;
    count: number;
    available: number;
    powerWatts?: number;
  }>;
  stockUtilizationRatio: number; // max(used/available)
  powerDistributionScore: number; // 0..100, higher is more evenly balanced
  powerSuitable: boolean;
  maxComponentPowerWatts: number;
  maxComponentPowerPercentOfRating?: number;
  score: number; // lower is better
}

export type OptimizerStopReason = 'complete' | 'time_limit' | 'node_limit' | 'state_cap';

export interface OptimizerResult {
  solutions: OptimizerSolution[];
  exhaustive: boolean;
  stopReason: OptimizerStopReason;
  stats: {
    evaluatedCombinations: number;
    uniqueStatesKept: number;
    prunedCount: number;
    elapsedMs: number;
    distinctStockValues: number;
  };
}

interface StockBucket {
  ohms: number;
  key: string;
  quantity: number;
  powerWatts?: number;
  tolerancePercent?: number;
}

interface CandidateState {
  ohms: number;
  node: CircuitNode;
  baseType: 'single' | 'series' | 'parallel' | 'mixed';
  usage: Map<string, number>;
  topologyKey: string;
  count: number;
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function canMergeUsage(a: Map<string, number>, b: Map<string, number>, avail: Map<string, number>): boolean {
  for (const [k, qtyB] of b.entries()) {
    const total = (a.get(k) ?? 0) + qtyB;
    if (total > (avail.get(k) ?? 0)) return false;
  }
  return true;
}

function mergeUsage(a: Map<string, number>, b: Map<string, number>): Map<string, number> {
  const out = new Map<string, number>(a);
  for (const [k, qtyB] of b.entries()) {
    out.set(k, (out.get(k) ?? 0) + qtyB);
  }
  return out;
}

function normalizeNode(type: 'series' | 'parallel', a: CircuitNode, b: CircuitNode): CircuitNode {
  const children: CircuitNode[] = [];
  if (a.type === type) {
    children.push(...a.children);
  } else {
    children.push(a);
  }
  if (b.type === type) {
    children.push(...b.children);
  } else {
    children.push(b);
  }

  // Canonical child order
  const withKeys = children.map((child) => ({ child, key: formatCircuitTopologyKey(child) }));
  withKeys.sort((x, y) => x.key.localeCompare(y.key));

  return {
    type,
    id: `${type[0]}_${withKeys.map((w) => w.key).join('_')}`,
    children: withKeys.map((w) => w.child),
  };
}

function classifyTopology(node: CircuitNode): 'single' | 'series' | 'parallel' | 'mixed' {
  if (node.type === 'resistor') return 'single';
  let hasSeries = node.type === 'series';
  let hasParallel = node.type === 'parallel';

  function scan(n: CircuitNode): void {
    if (n.type === 'series') {
      hasSeries = true;
      n.children.forEach(scan);
    } else if (n.type === 'parallel') {
      hasParallel = true;
      n.children.forEach(scan);
    }
  }
  scan(node);
  if (hasSeries && hasParallel) return 'mixed';
  return hasSeries ? 'series' : 'parallel';
}

function labelCircuitResistors(node: CircuitNode): CircuitNode {
  let idx = 1;
  function walk(n: CircuitNode): CircuitNode {
    if (n.type === 'resistor') {
      const label = `R${idx++}`;
      return { ...n, id: label, label };
    }
    return {
      ...n,
      id: `${n.type}_${idx}`,
      children: n.children.map(walk),
    };
  }
  return walk(node);
}

function groupInventory(inventory: OptimizerInventoryItem[]): {
  buckets: StockBucket[];
  availMap: Map<string, number>;
  bucketMap: Map<string, StockBucket>;
} {
  const byValue = new Map<string, StockBucket>();

  for (const item of inventory) {
    if (!Number.isFinite(item.ohms) || item.ohms <= 0 || !Number.isFinite(item.quantity) || item.quantity <= 0) {
      continue;
    }
    const key = String(Number(item.ohms.toPrecision(10)));
    const existing = byValue.get(key);
    const qty = Math.floor(item.quantity);
    if (qty <= 0) continue;

    if (existing) {
      existing.quantity += qty;
      if (item.powerWatts !== undefined) {
        existing.powerWatts =
          existing.powerWatts !== undefined ? Math.min(existing.powerWatts, item.powerWatts) : item.powerWatts;
      }
      if (item.tolerancePercent !== undefined) {
        existing.tolerancePercent =
          existing.tolerancePercent !== undefined
            ? Math.max(existing.tolerancePercent, item.tolerancePercent)
            : item.tolerancePercent;
      }
    } else {
      byValue.set(key, {
        ohms: Number(item.ohms.toPrecision(10)),
        key,
        quantity: qty,
        powerWatts: item.powerWatts,
        tolerancePercent: item.tolerancePercent,
      });
    }
  }

  const buckets = [...byValue.values()].sort((a, b) => a.ohms - b.ohms);
  const availMap = new Map<string, number>();
  const bucketMap = new Map<string, StockBucket>();
  for (const b of buckets) {
    availMap.set(b.key, b.quantity);
    bucketMap.set(b.key, b);
  }
  return { buckets, availMap, bucketMap };
}

function buildSolution(
  state: CandidateState,
  targetOhms: number,
  bucketMap: Map<string, StockBucket>,
  appliedVoltage: number | undefined,
  powerReservePercent: number,
): OptimizerSolution {
  const labeledNode = labelCircuitResistors(state.node);
  const equivalentOhms = computeEquivalentResistance(labeledNode);
  const errorOhms = equivalentOhms - targetOhms;
  const errorPercent = (errorOhms / targetOhms) * 100;
  const absErrorPercent = Math.abs(errorPercent);

  const usedComponents: OptimizerSolution['usedComponents'] = [];
  let maxStockRatio = 0;

  for (const [key, count] of state.usage.entries()) {
    const bucket = bucketMap.get(key)!;
    const ratio = count / bucket.quantity;
    if (ratio > maxStockRatio) maxStockRatio = ratio;
    usedComponents.push({
      ohms: bucket.ohms,
      count,
      available: bucket.quantity,
      powerWatts: bucket.powerWatts,
    });
  }
  usedComponents.sort((a, b) => a.ohms - b.ohms);

  // Power distribution score (with optional applied voltage, else normalized 1V test)
  const testVoltage = appliedVoltage !== undefined && appliedVoltage > 0 ? appliedVoltage : Math.sqrt(Math.max(equivalentOhms, 1));
  const evaluation = evaluateCircuit(labeledNode, testVoltage);

  let powerDistributionScore = 100;
  let maxComponentPowerWatts = 0;
  let powerSuitable = true;
  let maxComponentPowerPercentOfRating: number | undefined;

  if (evaluation && evaluation.resistors.length > 0) {
    const shares = evaluation.resistors.map((r) => r.powerSharePercent);
    const idealShare = 100 / evaluation.resistors.length;
    const maxDeviation = Math.max(...shares.map((s) => Math.abs(s - idealShare)));
    powerDistributionScore = Math.max(0, Math.min(100, 100 - maxDeviation * 1.2));
    maxComponentPowerWatts = Math.max(...evaluation.resistors.map((r) => r.power));

    if (appliedVoltage !== undefined && appliedVoltage > 0) {
      const deratingFactor = Math.max(0.05, 1 - powerReservePercent / 100);
      let worstRatingRatio = 0;
      let anyRated = false;
      for (const r of evaluation.resistors) {
        const key = String(Number(r.ohms.toPrecision(10)));
        const bucket = bucketMap.get(key);
        if (bucket?.powerWatts && bucket.powerWatts > 0) {
          anyRated = true;
          const pct = (r.power / bucket.powerWatts) * 100;
          if (pct > worstRatingRatio) worstRatingRatio = pct;
          if (r.power > bucket.powerWatts * deratingFactor) {
            powerSuitable = false;
          }
        }
      }
      if (anyRated) {
        maxComponentPowerPercentOfRating = worstRatingRatio;
      }
    }
  }

  // Multi-criteria score (lower is better):
  // Dominant factor: relative error
  // Secondary: component count, stock margin, power balance, power rating safety
  const score =
    absErrorPercent * 100 +
    (state.count - 1) * 1.2 +
    maxStockRatio * 0.5 +
    (100 - powerDistributionScore) * 0.015 +
    (powerSuitable ? 0 : 250);

  return {
    id: state.topologyKey,
    topology: classifyTopology(labeledNode),
    node: labeledNode,
    expression: formatCircuitExpression(labeledNode, formatResistanceCompact),
    topologyKey: state.topologyKey,
    equivalentOhms,
    errorOhms,
    errorPercent,
    absErrorPercent,
    componentCount: state.count,
    usedComponents,
    stockUtilizationRatio: maxStockRatio,
    powerDistributionScore,
    powerSuitable,
    maxComponentPowerWatts: appliedVoltage !== undefined && appliedVoltage > 0 ? maxComponentPowerWatts : 0,
    maxComponentPowerPercentOfRating,
    score,
  };
}

/**
 * Downsamples candidate states across log-resistance space while retaining
 * the closest states to the target resistance.
 */
function capStates(
  states: CandidateState[],
  targetOhms: number,
  cap: number,
): CandidateState[] {
  if (states.length <= cap) return states;

  const logTarget = Math.log10(targetOhms);
  const scored = states.map((s) => ({
    s,
    dist: Math.abs(Math.log10(s.ohms) - logTarget),
  }));
  scored.sort((a, b) => a.dist - b.dist);

  // Keep 60% closest to target, 40% spread across log range for series/parallel complementarity
  const closestCount = Math.floor(cap * 0.6);
  const kept: CandidateState[] = [];
  const usedKeys = new Set<string>();

  for (let i = 0; i < Math.min(closestCount, scored.length); i++) {
    kept.push(scored[i].s);
    usedKeys.add(scored[i].s.topologyKey);
  }

  const remaining = scored.slice(closestCount);
  if (remaining.length > 0 && kept.length < cap) {
    remaining.sort((a, b) => a.s.ohms - b.s.ohms);
    const need = cap - kept.length;
    const step = remaining.length / need;
    for (let i = 0; i < need; i++) {
      const idx = Math.min(remaining.length - 1, Math.floor(i * step));
      const st = remaining[idx].s;
      if (!usedKeys.has(st.topologyKey)) {
        kept.push(st);
        usedKeys.add(st.topologyKey);
      }
    }
  }

  return kept;
}

export function optimizeResistors(options: OptimizerOptions): OptimizerResult {
  const start = nowMs();
  const {
    targetOhms,
    inventory,
    maxComponents,
    maxErrorPercent,
    allowedTopologies,
    maxResults = 20,
    appliedVoltage,
    powerReservePercent = 50,
    searchBudget,
  } = options;

  const clampedMaxComponents = Math.max(1, Math.min(6, Math.floor(maxComponents)));
  const allowSeries = allowedTopologies.includes('series') || allowedTopologies.includes('mixed');
  const allowParallel = allowedTopologies.includes('parallel') || allowedTopologies.includes('mixed');
  const allowMixed = allowedTopologies.includes('mixed');
  const maxStatesPerLevel = searchBudget?.maxStatesPerLevel ?? 1800;
  const maxNodesEvaluated = searchBudget?.maxNodesEvaluated ?? 250_000;
  const maxTimeMs = searchBudget?.maxTimeMs ?? 2500;

  if (!Number.isFinite(targetOhms) || targetOhms <= 0 || allowedTopologies.length === 0) {
    return {
      solutions: [],
      exhaustive: true,
      stopReason: 'complete',
      stats: {
        evaluatedCombinations: 0,
        uniqueStatesKept: 0,
        prunedCount: 0,
        elapsedMs: nowMs() - start,
        distinctStockValues: 0,
      },
    };
  }

  const { buckets, availMap, bucketMap } = groupInventory(inventory);
  if (buckets.length === 0) {
    return {
      solutions: [],
      exhaustive: true,
      stopReason: 'complete',
      stats: {
        evaluatedCombinations: 0,
        uniqueStatesKept: 0,
        prunedCount: 0,
        elapsedMs: nowMs() - start,
        distinctStockValues: 0,
      },
    };
  }

  const levels: CandidateState[][] = Array.from({ length: clampedMaxComponents + 1 }, () => []);
  const seenTopology = new Set<string>();
  const matchedSolutions = new Map<string, OptimizerSolution>();

  let evaluatedCombinations = 0;
  let prunedCount = 0;
  let exhaustive = true;
  let stopReason: OptimizerStopReason = 'complete';

  const maxAllowedOhms = targetOhms * (1 + maxErrorPercent / 100);
  const minAllowedOhms = targetOhms * Math.max(0, 1 - maxErrorPercent / 100);

  function considerSolution(state: CandidateState): void {
    const absErr = Math.abs((state.ohms - targetOhms) / targetOhms) * 100;
    if (absErr > maxErrorPercent + 1e-9) return;
    const topo = classifyTopology(state.node);
    if (topo === 'mixed' && !allowMixed) return;
    if (topo === 'series' && !allowSeries) return;
    if (topo === 'parallel' && !allowParallel) return;
    if (!matchedSolutions.has(state.topologyKey)) {
      matchedSolutions.set(
        state.topologyKey,
        buildSolution(state, targetOhms, bucketMap, appliedVoltage, powerReservePercent),
      );
    }
  }

  // Level 1: single stock resistors
  for (const bucket of buckets) {
    evaluatedCombinations++;
    const node: CircuitNode = {
      type: 'resistor',
      id: `r_${bucket.key}`,
      label: `R1`,
      ohms: bucket.ohms,
    };
    const key = formatCircuitTopologyKey(node);
    const usage = new Map<string, number>([[bucket.key, 1]]);
    const state: CandidateState = {
      ohms: bucket.ohms,
      node,
      baseType: 'single',
      usage,
      topologyKey: key,
      count: 1,
    };
    seenTopology.add(key);
    considerSolution(state);

    // Pure series pruning: single values strictly above maxAllowedOhms can never be reduced
    if (!allowParallel && !allowMixed && bucket.ohms > maxAllowedOhms) {
      prunedCount++;
      continue;
    }
    // Pure parallel pruning: single values strictly below minAllowedOhms can never be increased
    if (!allowSeries && !allowMixed && bucket.ohms < minAllowedOhms) {
      prunedCount++;
      continue;
    }
    levels[1].push(state);
  }

  // Higher levels: DP composition (left size i, right size j, i + j = k)
  for (let k = 2; k <= clampedMaxComponents; k++) {
    if (stopReason !== 'complete') break;
    const currentLevel: CandidateState[] = [];

    for (let i = 1; i <= Math.floor(k / 2); i++) {
      const j = k - i;
      const listA = levels[i];
      const listB = levels[j];

      for (let idxA = 0; idxA < listA.length; idxA++) {
        if (stopReason !== 'complete') break;
        const a = listA[idxA];
        const startB = i === j ? idxA : 0;

        for (let idxB = startB; idxB < listB.length; idxB++) {
          evaluatedCombinations++;

          if (evaluatedCombinations >= maxNodesEvaluated) {
            exhaustive = false;
            stopReason = 'node_limit';
            break;
          }
          if ((evaluatedCombinations & 1023) === 0 && nowMs() - start >= maxTimeMs) {
            exhaustive = false;
            stopReason = 'time_limit';
            break;
          }

          const b = listB[idxB];
          if (!canMergeUsage(a.usage, b.usage, availMap)) {
            prunedCount++;
            continue;
          }

          // SERIES combination
          if (allowSeries) {
            const canBuildPureSeries = a.baseType !== 'parallel' && b.baseType !== 'parallel' && a.baseType !== 'mixed' && b.baseType !== 'mixed';
            if (allowMixed || canBuildPureSeries) {
              const rSeries = a.ohms + b.ohms;
              const pureSeriesOnly = !allowParallel && !allowMixed;
              if (pureSeriesOnly && rSeries > maxAllowedOhms) {
                prunedCount++;
              } else if (Number.isFinite(rSeries) && rSeries > 0) {
                const node = normalizeNode('series', a.node, b.node);
                const key = formatCircuitTopologyKey(node);
                if (!seenTopology.has(key)) {
                  seenTopology.add(key);
                  const state: CandidateState = {
                    ohms: rSeries,
                    node,
                    baseType: canBuildPureSeries ? 'series' : 'mixed',
                    usage: mergeUsage(a.usage, b.usage),
                    topologyKey: key,
                    count: k,
                  };
                  considerSolution(state);
                  if (k < clampedMaxComponents) {
                    currentLevel.push(state);
                  }
                }
              }
            }
          }

          // PARALLEL combination
          if (allowParallel) {
            const canBuildPureParallel = a.baseType !== 'series' && b.baseType !== 'series' && a.baseType !== 'mixed' && b.baseType !== 'mixed';
            if (allowMixed || canBuildPureParallel) {
              const rParallel = (a.ohms * b.ohms) / (a.ohms + b.ohms);
              const pureParallelOnly = !allowSeries && !allowMixed;
              if (pureParallelOnly && rParallel < minAllowedOhms) {
                prunedCount++;
              } else if (Number.isFinite(rParallel) && rParallel > 0) {
                const node = normalizeNode('parallel', a.node, b.node);
                const key = formatCircuitTopologyKey(node);
                if (!seenTopology.has(key)) {
                  seenTopology.add(key);
                  const state: CandidateState = {
                    ohms: rParallel,
                    node,
                    baseType: canBuildPureParallel ? 'parallel' : 'mixed',
                    usage: mergeUsage(a.usage, b.usage),
                    topologyKey: key,
                    count: k,
                  };
                  considerSolution(state);
                  if (k < clampedMaxComponents) {
                    currentLevel.push(state);
                  }
                }
              }
            }
          }
        }
      }
    }

    if (k < clampedMaxComponents) {
      if (currentLevel.length > maxStatesPerLevel) {
        exhaustive = false;
        if (stopReason === 'complete') stopReason = 'state_cap';
        levels[k] = capStates(currentLevel, targetOhms, maxStatesPerLevel);
      } else {
        levels[k] = currentLevel;
      }
    }
  }

  const solutions = [...matchedSolutions.values()]
    .sort((a, b) => a.score - b.score || a.absErrorPercent - b.absErrorPercent || a.componentCount - b.componentCount)
    .slice(0, maxResults);

  return {
    solutions,
    exhaustive,
    stopReason,
    stats: {
      evaluatedCombinations,
      uniqueStatesKept: seenTopology.size,
      prunedCount,
      elapsedMs: nowMs() - start,
      distinctStockValues: buckets.length,
    },
  };
}
