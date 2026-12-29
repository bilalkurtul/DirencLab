/**
 * Series, parallel, and arbitrary mixed series-parallel resistor network analyzer.
 */

export type CircuitNode =
  | {
      type: 'resistor';
      id: string;
      label: string;
      ohms: number;
    }
  | {
      type: 'series';
      id: string;
      children: CircuitNode[];
    }
  | {
      type: 'parallel';
      id: string;
      children: CircuitNode[];
    };

export interface EvaluatedResistor {
  id: string;
  label: string;
  ohms: number;
  voltage: number;
  current: number;
  power: number;
  powerSharePercent: number;
}

export interface CircuitEvaluation {
  equivalentOhms: number;
  supplyVoltage: number;
  totalCurrent: number;
  totalPower: number;
  resistors: EvaluatedResistor[];
  shortCircuit: boolean;
  openCircuit: boolean;
}

export interface CircuitValidationError {
  code: 'EMPTY_GROUP' | 'INVALID_RESISTANCE' | 'NEGATIVE_RESISTANCE' | 'INVALID_VOLTAGE';
  nodeId?: string;
  label?: string;
}

export function validateCircuit(node: CircuitNode, supplyVoltage: number): CircuitValidationError[] {
  const errors: CircuitValidationError[] = [];

  if (!Number.isFinite(supplyVoltage) || supplyVoltage < 0) {
    errors.push({ code: 'INVALID_VOLTAGE' });
  }

  function walk(n: CircuitNode): void {
    if (n.type === 'resistor') {
      if (!Number.isFinite(n.ohms)) {
        errors.push({ code: 'INVALID_RESISTANCE', nodeId: n.id, label: n.label });
      } else if (n.ohms < 0) {
        errors.push({ code: 'NEGATIVE_RESISTANCE', nodeId: n.id, label: n.label });
      }
      return;
    }
    if (n.children.length === 0) {
      errors.push({ code: 'EMPTY_GROUP', nodeId: n.id });
      return;
    }
    for (const child of n.children) {
      walk(child);
    }
  }

  walk(node);
  return errors;
}

export function computeEquivalentResistance(node: CircuitNode): number {
  if (node.type === 'resistor') {
    if (!Number.isFinite(node.ohms) || node.ohms < 0) return Number.NaN;
    return node.ohms;
  }

  if (node.children.length === 0) return Number.NaN;

  if (node.type === 'series') {
    let sum = 0;
    for (const child of node.children) {
      const r = computeEquivalentResistance(child);
      if (!Number.isFinite(r)) return Number.NaN;
      sum += r;
    }
    return sum;
  }

  // Parallel: handle 0 Ω branches explicitly (short circuit -> 0 Ω equivalent)
  let conductance = 0;
  for (const child of node.children) {
    const r = computeEquivalentResistance(child);
    if (!Number.isFinite(r)) return Number.NaN;
    if (r === 0) return 0;
    conductance += 1 / r;
  }
  return conductance === 0 ? Number.POSITIVE_INFINITY : 1 / conductance;
}

export function countResistors(node: CircuitNode): number {
  if (node.type === 'resistor') return 1;
  return node.children.reduce((acc, child) => acc + countResistors(child), 0);
}

export function evaluateCircuit(node: CircuitNode, supplyVoltage: number): CircuitEvaluation | null {
  const errors = validateCircuit(node, supplyVoltage);
  if (errors.length > 0) return null;

  const equivalentOhms = computeEquivalentResistance(node);
  if (!Number.isFinite(equivalentOhms)) return null;

  const shortCircuit = equivalentOhms === 0 && supplyVoltage > 0;
  const openCircuit = equivalentOhms === Number.POSITIVE_INFINITY;
  const totalCurrent = shortCircuit ? Number.POSITIVE_INFINITY : equivalentOhms === 0 ? 0 : supplyVoltage / equivalentOhms;
  const totalPower = shortCircuit ? Number.POSITIVE_INFINITY : supplyVoltage * totalCurrent;

  const resistors: EvaluatedResistor[] = [];

  function distribute(n: CircuitNode, nodeVoltage: number, nodeCurrent: number): void {
    if (n.type === 'resistor') {
      const power = Number.isFinite(nodeVoltage) && Number.isFinite(nodeCurrent) ? nodeVoltage * nodeCurrent : Number.NaN;
      resistors.push({
        id: n.id,
        label: n.label,
        ohms: n.ohms,
        voltage: nodeVoltage,
        current: nodeCurrent,
        power,
        powerSharePercent:
          Number.isFinite(power) && Number.isFinite(totalPower) && totalPower > 0
            ? (power / totalPower) * 100
            : 0,
      });
      return;
    }

    if (n.type === 'series') {
      for (const child of n.children) {
        const rChild = computeEquivalentResistance(child);
        const childVoltage = Number.isFinite(nodeCurrent) ? nodeCurrent * rChild : 0;
        distribute(child, childVoltage, nodeCurrent);
      }
      return;
    }

    // Parallel branch: every child shares nodeVoltage
    const rEq = computeEquivalentResistance(n);
    if (rEq === 0) {
      // Short circuit branch(es): current divides only across 0 Ω branches
      const zeroCount = n.children.filter((c) => computeEquivalentResistance(c) === 0).length;
      for (const child of n.children) {
        const rChild = computeEquivalentResistance(child);
        if (rChild === 0) {
          distribute(child, 0, Number.isFinite(nodeCurrent) ? nodeCurrent / zeroCount : Number.POSITIVE_INFINITY);
        } else {
          distribute(child, 0, 0);
        }
      }
      return;
    }

    for (const child of n.children) {
      const rChild = computeEquivalentResistance(child);
      const childCurrent = rChild === 0 ? Number.POSITIVE_INFINITY : nodeVoltage / rChild;
      distribute(child, nodeVoltage, childCurrent);
    }
  }

  distribute(node, supplyVoltage, totalCurrent);

  return {
    equivalentOhms,
    supplyVoltage,
    totalCurrent,
    totalPower,
    resistors,
    shortCircuit,
    openCircuit,
  };
}

export function formatCircuitExpression(node: CircuitNode, formatter: (ohms: number) => string): string {
  if (node.type === 'resistor') return formatter(node.ohms);
  const sep = node.type === 'series' ? ' + ' : ' ∥ ';
  const inner = node.children.map((c) => formatCircuitExpression(c, formatter)).join(sep);
  return node.children.length > 1 ? `(${inner})` : inner;
}

export function formatCircuitTopologyKey(node: CircuitNode): string {
  if (node.type === 'resistor') return `${Number(node.ohms.toPrecision(12))}`;
  const sep = node.type === 'series' ? '+' : '|';
  const childKeys = node.children.map(formatCircuitTopologyKey).sort();
  return `${node.type[0]}(${childKeys.join(sep)})`;
}

export function flattenResistorValues(node: CircuitNode): number[] {
  if (node.type === 'resistor') return [node.ohms];
  return node.children.flatMap(flattenResistorValues);
}

/**
 * Convenience helpers for quick flat calculations.
 */
export function seriesEquivalent(values: number[]): number {
  if (values.length === 0) return Number.NaN;
  let sum = 0;
  for (const v of values) {
    if (!Number.isFinite(v) || v < 0) return Number.NaN;
    sum += v;
  }
  return sum;
}

export function parallelEquivalent(values: number[]): number {
  if (values.length === 0) return Number.NaN;
  let conductance = 0;
  for (const v of values) {
    if (!Number.isFinite(v) || v < 0) return Number.NaN;
    if (v === 0) return 0;
    conductance += 1 / v;
  }
  return 1 / conductance;
}
