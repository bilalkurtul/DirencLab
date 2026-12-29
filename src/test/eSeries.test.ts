import { describe, expect, it } from 'vitest';
import {
  E12_VALUES,
  E192_VALUES,
  E24_VALUES,
  E48_VALUES,
  E6_VALUES,
  E96_VALUES,
  findNearestAcrossAllSeries,
  findNearestInSeries,
  generateSeriesValues,
} from '../core/eSeries';

describe('IEC 60063 E-series tables and lookup', () => {
  it('contains exact IEC standard item counts', () => {
    expect(E6_VALUES).toHaveLength(6);
    expect(E12_VALUES).toHaveLength(12);
    expect(E24_VALUES).toHaveLength(24);
    expect(E48_VALUES).toHaveLength(48);
    expect(E96_VALUES).toHaveLength(96);
    expect(E192_VALUES).toHaveLength(192);
  });

  it('maintains strictly increasing order in every table', () => {
    for (const table of [E6_VALUES, E12_VALUES, E24_VALUES, E48_VALUES, E96_VALUES, E192_VALUES]) {
      for (let i = 1; i < table.length; i++) {
        expect(table[i]).toBeGreaterThan(table[i - 1]);
      }
      expect(table[0]).toBe(table === E6_VALUES || table === E12_VALUES || table === E24_VALUES ? 10 : 100);
    }
  });

  it('respects IEC subset inclusions (E6 ⊂ E12 ⊂ E24 and E48 ⊂ E96 ⊂ E192)', () => {
    expect(E6_VALUES.every((v) => E12_VALUES.includes(v))).toBe(true);
    expect(E12_VALUES.every((v) => E24_VALUES.includes(v))).toBe(true);
    expect(E48_VALUES.every((v) => E96_VALUES.includes(v))).toBe(true);
    expect(E96_VALUES.every((v) => E192_VALUES.includes(v))).toBe(true);
  });

  it('includes IEC 60063 canonical exception value 920 in E192', () => {
    expect(E192_VALUES).toContain(920);
    expect(E192_VALUES).not.toContain(919);
  });

  it('finds exact matches across series', () => {
    const match = findNearestInSeries(4700, 'E12');
    expect(match).not.toBeNull();
    expect(match!.exactMatch).toBe(true);
    expect(match!.closest).toBe(4700);
    expect(match!.lower).toBe(4700);
    expect(match!.upper).toBe(4700);
  });

  it('finds lower, closest, and upper values for non-standard 3.5 kΩ', () => {
    const e12 = findNearestInSeries(3500, 'E12')!;
    expect(e12.lower).toBe(3300);
    expect(e12.upper).toBe(3900);
    expect(e12.closest).toBe(3300);

    const e24 = findNearestInSeries(3500, 'E24')!;
    expect(e24.lower).toBe(3300);
    expect(e24.upper).toBe(3600);
    expect(e24.closest).toBe(3600);

    const e96 = findNearestInSeries(3500, 'E96')!;
    expect(e96.lower).toBe(3480);
    expect(e96.upper).toBe(3570);
    expect(e96.closest).toBe(3480);
  });

  it('returns matches for all 6 series and rejects invalid inputs', () => {
    const all = findNearestAcrossAllSeries(1234);
    expect(all).toHaveLength(6);
    expect(findNearestInSeries(0, 'E24')).toBeNull();
    expect(findNearestInSeries(-100, 'E96')).toBeNull();
    expect(generateSeriesValues('E6', 100, 1000)).toEqual([100, 150, 220, 330, 470, 680, 1000]);
  });

  it('ensures worst-case rounding error shrinks monotonically with denser series', () => {
    const e6Err = Math.abs(findNearestInSeries(3500, 'E6')!.closestErrorPercent);
    const e24Err = Math.abs(findNearestInSeries(3500, 'E24')!.closestErrorPercent);
    const e96Err = Math.abs(findNearestInSeries(3500, 'E96')!.closestErrorPercent);
    const e192Err = Math.abs(findNearestInSeries(3500, 'E192')!.closestErrorPercent);
    expect(e24Err).toBeLessThanOrEqual(e6Err);
    expect(e96Err).toBeLessThanOrEqual(e24Err);
    expect(e192Err).toBeLessThanOrEqual(e96Err);
  });
});
