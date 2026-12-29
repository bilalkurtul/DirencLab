import { describe, expect, it } from 'vitest';
import { calculateLedResistor, recommendPowerRating } from '../core/led';

describe('LED current-limiting resistor calculator', () => {
  it('computes single LED on 5V (Vf=2V, If=20mA -> 150 Ω)', () => {
    const res = calculateLedResistor({
      supplyVoltage: 5,
      forwardVoltage: 2,
      targetCurrentMa: 20,
      ledCount: 1,
      topology: 'series',
      series: 'E24',
    });
    expect(res.valid).toBe(true);
    expect(res.idealOhms).toBeCloseTo(150, 6);
    expect(res.recommendedOhms).toBe(150);
    expect(res.actualCurrentMa).toBeCloseTo(20, 6);
    expect(res.actualResistorPowerWatts).toBeCloseTo(0.06, 6);
    expect(res.recommendedStandardRatingWatts).toBe(0.125);
  });

  it('computes 3 LEDs in series on 12V', () => {
    const res = calculateLedResistor({
      supplyVoltage: 12,
      forwardVoltage: 3,
      targetCurrentMa: 20,
      ledCount: 3,
      topology: 'series',
      series: 'E12',
    });
    expect(res.valid).toBe(true);
    expect(res.idealOhms).toBeCloseTo(150, 6);
    expect(res.efficiencyPercent).toBeCloseTo(75, 4);
  });

  it('warns on parallel LEDs with shared resistor', () => {
    const res = calculateLedResistor({
      supplyVoltage: 5,
      forwardVoltage: 2,
      targetCurrentMa: 20,
      ledCount: 3,
      topology: 'parallel',
      series: 'E24',
    });
    expect(res.valid).toBe(true);
    expect(res.parallelMismatchWarning).toBe(true);
    expect(res.idealOhms).toBeCloseTo(50, 6);
    expect(res.recommendedOhms).toBe(51); // next upper E24 value
  });

  it('rejects insufficient supply voltage', () => {
    const res = calculateLedResistor({
      supplyVoltage: 5,
      forwardVoltage: 3,
      targetCurrentMa: 20,
      ledCount: 2,
      topology: 'series',
    });
    expect(res.valid).toBe(false);
    expect(res.errorCode).toBe('INSUFFICIENT_SUPPLY_VOLTAGE');
  });

  it('selects power rating with safety factor', () => {
    expect(recommendPowerRating(0.1, 2)).toBe(0.25);
    expect(recommendPowerRating(0.2, 2)).toBe(0.5);
    expect(recommendPowerRating(0.6, 2)).toBe(2);
  });
});
