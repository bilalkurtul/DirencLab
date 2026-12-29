import { describe, expect, it } from 'vitest';
import {
  formatCurrent,
  formatFrequency,
  formatPower,
  formatResistance,
  formatTime,
  formatVoltage,
  parseResistance,
  parseSIValue,
} from '../core/units';

describe('units parsing and formatting', () => {
  it('parses plain numeric resistance strings', () => {
    expect(parseResistance('100')).toBe(100);
    expect(parseResistance('4700 Ω')).toBe(4700);
    expect(parseResistance('0')).toBe(0);
  });

  it('parses SI prefixes and Turkish decimal commas', () => {
    expect(parseResistance('4,7k')).toBeCloseTo(4700, 6);
    expect(parseResistance('1.5MΩ')).toBeCloseTo(1_500_000, 3);
    expect(parseResistance('250 mΩ')).toBeCloseTo(0.25, 6);
    expect(parseResistance('2.2G')).toBeCloseTo(2.2e9, 0);
  });

  it('parses RKM shorthand notation', () => {
    expect(parseResistance('4k7')).toBeCloseTo(4700, 6);
    expect(parseResistance('2M2')).toBeCloseTo(2_200_000, 3);
    expect(parseResistance('10R')).toBe(10);
    expect(parseResistance('R47')).toBeCloseTo(0.47, 6);
    expect(parseResistance('0R22')).toBeCloseTo(0.22, 6);
  });

  it('rejects empty, malformed, and negative RKM resistance values', () => {
    expect(Number.isNaN(parseResistance(''))).toBe(true);
    expect(Number.isNaN(parseResistance('abc'))).toBe(true);
    expect(Number.isNaN(parseResistance('-4k7'))).toBe(true);
    expect(Number.isNaN(parseResistance('10kk'))).toBe(true);
  });

  it('parses general SI values with base units', () => {
    expect(parseSIValue('100nF', 'F')).toBeCloseTo(1e-7, 12);
    expect(parseSIValue('4,7u', 'F')).toBeCloseTo(4.7e-6, 12);
    expect(parseSIValue('25 mA', 'A')).toBeCloseTo(0.025, 9);
    expect(parseSIValue('3.3V', 'V')).toBeCloseTo(3.3, 9);
    expect(parseSIValue('1.2kHz', 'Hz')).toBeCloseTo(1200, 6);
  });

  it('formats resistance across decades', () => {
    expect(formatResistance(0)).toBe('0 Ω');
    expect(formatResistance(0.047)).toBe('47 mΩ');
    expect(formatResistance(470)).toBe('470 Ω');
    expect(formatResistance(4700)).toBe('4.7 kΩ');
    expect(formatResistance(2_200_000)).toBe('2.2 MΩ');
    expect(formatResistance(1_000_000_000)).toBe('1 GΩ');
  });

  it('formats voltage, current, power, time, and frequency', () => {
    expect(formatVoltage(3.3)).toBe('3.3 V');
    expect(formatVoltage(0.05)).toBe('50 mV');
    expect(formatCurrent(0.02)).toBe('20 mA');
    expect(formatCurrent(0.000015)).toBe('15 µA');
    expect(formatPower(0.25)).toBe('250 mW');
    expect(formatPower(2.5)).toBe('2.5 W');
    expect(formatTime(0.001)).toBe('1 ms');
    expect(formatFrequency(1591.55)).toBe('1.592 kHz');
  });

  it('handles non-finite values safely when formatting', () => {
    expect(formatResistance(Number.NaN)).toBe('—');
    expect(formatCurrent(Number.POSITIVE_INFINITY)).toBe('—');
    expect(formatPower(Number.NEGATIVE_INFINITY)).toBe('—');
  });
});
