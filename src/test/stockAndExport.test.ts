import { describe, expect, it } from 'vitest';
import {
  exportStockToCsv,
  getDefaultStarterStock,
  importStockFromCsv,
  normalizeStockItem,
} from '../core/stock';
import { buildPrintableHtmlReport, rowsToCsv } from '../core/export';

describe('stock CSV persistence and export helpers', () => {
  it('round-trips starter stock through CSV export and import', () => {
    const original = getDefaultStarterStock();
    const csv = exportStockToCsv(original);
    const parsed = importStockFromCsv(csv);
    expect(parsed.skippedRows).toBe(0);
    expect(parsed.items).toHaveLength(original.length);
    expect(parsed.items[0].ohms).toBe(original[0].ohms);
    expect(parsed.items[0].quantity).toBe(original[0].quantity);
  });

  it('parses semicolon CSV with RKM values, quoted notes, and skips invalid rows', () => {
    const csv = [
      'value;tolerance;power;qty;package;note',
      '4k7;1;0.25;25;THT-1/4W;"Drawer A, bin 2"',
      'invalid_ohm;5;0.25;10;0603;skip me',
      '100R;5;0.5;12;0805;ok',
    ].join('\n');
    const res = importStockFromCsv(csv);
    expect(res.items).toHaveLength(2);
    expect(res.skippedRows).toBe(1);
    expect(res.items[0].ohms).toBe(4700);
    expect(res.items[0].note).toBe('Drawer A, bin 2');
    expect(res.items[1].ohms).toBe(100);
  });

  it('normalizes stock items safely and rejects non-positive resistance', () => {
    expect(normalizeStockItem({ ohms: 0, quantity: 5 })).toBeNull();
    expect(normalizeStockItem({ ohms: -10, quantity: 5 })).toBeNull();
    const item = normalizeStockItem({ ohms: 1000, quantity: 3.9 });
    expect(item?.quantity).toBe(3);
  });

  it('escapes CSV formulas/quotes and HTML report content', () => {
    const csv = rowsToCsv(['a', 'b'], [['hello, "world"', 123]]);
    expect(csv).toContain('"hello, ""world"""');

    const html = buildPrintableHtmlReport(
      'Test <script>',
      'Sub',
      [{ heading: 'Metrics', keyValues: [{ label: 'R', value: '10 Ω' }] }],
    );
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
