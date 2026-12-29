import { describe, expect, it } from 'vitest';
import {
  decodeColorBands,
  encodeResistanceToBands,
  getDefaultBands,
} from '../core/colorCode';

describe('IEC 60062 resistor color code engine', () => {
  it('decodes a 3-band 10 kΩ ±20% resistor', () => {
    const res = decodeColorBands(3, ['brown', 'black', 'orange']);
    expect(res).not.toBeNull();
    expect(res!.resistanceOhms).toBe(10_000);
    expect(res!.tolerancePercent).toBe(20);
    expect(res!.minOhms).toBe(8_000);
    expect(res!.maxOhms).toBe(12_000);
  });

  it('decodes a 4-band 4.7 kΩ ±5% resistor', () => {
    const res = decodeColorBands(4, ['yellow', 'violet', 'red', 'gold']);
    expect(res).not.toBeNull();
    expect(res!.resistanceOhms).toBe(4_700);
    expect(res!.tolerancePercent).toBe(5);
    expect(res!.minOhms).toBeCloseTo(4_465, 6);
    expect(res!.maxOhms).toBeCloseTo(4_935, 6);
  });

  it('decodes a 4-band sub-ohm 0.22 Ω ±10% resistor', () => {
    const res = decodeColorBands(4, ['red', 'red', 'silver', 'silver']);
    expect(res).not.toBeNull();
    expect(res!.resistanceOhms).toBeCloseTo(0.22, 6);
    expect(res!.tolerancePercent).toBe(10);
  });

  it('decodes a 5-band 49.9 kΩ ±1% resistor', () => {
    const res = decodeColorBands(5, ['yellow', 'white', 'white', 'red', 'brown']);
    expect(res).not.toBeNull();
    expect(res!.resistanceOhms).toBe(49_900);
    expect(res!.tolerancePercent).toBe(1);
  });

  it('decodes a 6-band 10 kΩ ±1% 50 ppm/K resistor', () => {
    const res = decodeColorBands(6, ['brown', 'black', 'black', 'red', 'brown', 'red']);
    expect(res).not.toBeNull();
    expect(res!.resistanceOhms).toBe(10_000);
    expect(res!.tolerancePercent).toBe(1);
    expect(res!.tcrPpm).toBe(50);
  });

  it('decodes precision 6-band TCR values accurately', () => {
    expect(decodeColorBands(6, ['brown', 'black', 'black', 'brown', 'green', 'blue'])?.tcrPpm).toBe(10);
    expect(decodeColorBands(6, ['brown', 'black', 'black', 'brown', 'violet', 'violet'])?.tcrPpm).toBe(5);
    expect(decodeColorBands(6, ['brown', 'black', 'black', 'brown', 'grey', 'orange'])?.tcrPpm).toBe(15);
    expect(decodeColorBands(6, ['brown', 'black', 'black', 'brown', 'brown', 'brown'])?.tcrPpm).toBe(100);
  });

  it('encodes standard values to exact 4-band and 5-band codes', () => {
    const enc4 = encodeResistanceToBands(220, 4, 5);
    expect(enc4?.bands).toEqual(['red', 'red', 'brown', 'gold']);
    expect(enc4?.actualOhms).toBe(220);

    const enc5 = encodeResistanceToBands(100_000, 5, 1);
    expect(enc5?.bands).toEqual(['brown', 'black', 'black', 'orange', 'brown']);
    expect(enc5?.actualOhms).toBe(100_000);
  });

  it('encodes pink multiplier for very small precision values', () => {
    const enc = encodeResistanceToBands(0.15, 5, 1);
    expect(enc).not.toBeNull();
    expect(enc!.bands).toEqual(['brown', 'green', 'black', 'pink', 'brown']);
    expect(enc!.actualOhms).toBeCloseTo(0.15, 6);
  });

  it('round-trips encode -> decode for values spanning 0.1 Ω to 10 MΩ', () => {
    const testValues = [0.47, 1, 4.7, 10, 47, 100, 330, 1000, 4700, 10000, 49900, 100000, 470000, 1000000, 10000000];
    for (const val of testValues) {
      const enc = encodeResistanceToBands(val, 5, 1);
      expect(enc).not.toBeNull();
      const dec = decodeColorBands(5, enc!.bands);
      expect(dec).not.toBeNull();
      expect(dec!.resistanceOhms).toBeCloseTo(val, 5);
    }
  });

  it('returns null on invalid band arrays or non-positive resistance encoding', () => {
    expect(decodeColorBands(4, ['brown', 'black'])).toBeNull();
    expect(decodeColorBands(4, ['gold', 'black', 'brown', 'gold'])).toBeNull();
    expect(encodeResistanceToBands(0, 4, 5)).toBeNull();
    expect(encodeResistanceToBands(-100, 4, 5)).toBeNull();
    expect(encodeResistanceToBands(Number.NaN, 5, 1)).toBeNull();
  });

  it('provides valid default band presets for all 4 band counts', () => {
    for (const count of [3, 4, 5, 6] as const) {
      const bands = getDefaultBands(count);
      expect(bands).toHaveLength(count);
      expect(decodeColorBands(count, bands)).not.toBeNull();
    }
  });
});
