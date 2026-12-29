import { parseResistance } from './units';

export type PackageType = 'THT-1/4W' | 'THT-1/2W' | 'THT-1W' | '0402' | '0603' | '0805' | '1206' | '2512' | 'other';

export interface StockItem {
  id: string;
  ohms: number;
  tolerancePercent: number;
  powerWatts: number;
  quantity: number;
  packageType: PackageType;
  note: string;
  updatedAt: string;
}

export const PACKAGE_TYPES: readonly PackageType[] = [
  'THT-1/4W',
  'THT-1/2W',
  'THT-1W',
  '0402',
  '0603',
  '0805',
  '1206',
  '2512',
  'other',
];

export function createStockId(): string {
  return `stk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Realistic bench kit starter inventory so the optimizer works immediately on first load. */
export function getDefaultStarterStock(): StockItem[] {
  const now = new Date().toISOString();
  const baseValues: Array<[number, number]> = [
    [10, 20],
    [22, 20],
    [47, 20],
    [100, 30],
    [150, 20],
    [220, 30],
    [330, 30],
    [470, 30],
    [680, 20],
    [1_000, 40],
    [1_500, 20],
    [2_200, 30],
    [3_300, 25],
    [4_700, 40],
    [6_800, 20],
    [10_000, 40],
    [15_000, 20],
    [22_000, 25],
    [33_000, 20],
    [47_000, 30],
    [100_000, 30],
    [220_000, 15],
    [470_000, 15],
    [1_000_000, 20],
  ];

  return baseValues.map(([ohms, quantity], idx) => ({
    id: `starter_${idx + 1}`,
    ohms,
    tolerancePercent: ohms >= 100 && ohms <= 100_000 ? 1 : 5,
    powerWatts: 0.25,
    quantity,
    packageType: 'THT-1/4W',
    note: '',
    updatedAt: now,
  }));
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportStockToCsv(items: StockItem[]): string {
  const header = ['ohms', 'tolerance_percent', 'power_watts', 'quantity', 'package_type', 'note'].join(',');
  const rows = items.map((item) =>
    [
      item.ohms,
      item.tolerancePercent,
      item.powerWatts,
      item.quantity,
      item.packageType,
      item.note,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header, ...rows].join('\n');
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',' || ch === ';') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export interface CsvImportResult {
  items: StockItem[];
  skippedRows: number;
  errors: string[];
}

export function importStockFromCsv(csvText: string): CsvImportResult {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { items: [], skippedRows: 0, errors: ['empty_csv'] };
  }

  const firstCells = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCells.some((c) =>
    ['ohms', 'value', 'resistance', 'deger', 'değer', 'direnç', 'direnc'].includes(c),
  );

  const startIndex = hasHeader ? 1 : 0;
  const now = new Date().toISOString();
  const items: StockItem[] = [];
  let skippedRows = 0;
  const errors: string[] = [];

  for (let i = startIndex; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    if (cells.length === 0 || !cells[0]) {
      skippedRows++;
      continue;
    }

    const ohms = parseResistance(cells[0]);
    if (!Number.isFinite(ohms) || ohms <= 0) {
      skippedRows++;
      errors.push(`Row ${i + 1}: invalid resistance "${cells[0]}"`);
      continue;
    }

    const tolRaw = cells[1] ? Number(cells[1].replace(',', '.').replace('%', '')) : 1;
    const pwrRaw = cells[2] ? Number(cells[2].replace(',', '.').replace(/[wW]/g, '')) : 0.25;
    const qtyRaw = cells[3] ? Number(cells[3]) : 1;
    const pkgRaw = (cells[4] ?? 'THT-1/4W') as PackageType;
    const note = cells[5] ?? '';

    const tolerancePercent = Number.isFinite(tolRaw) && tolRaw >= 0 && tolRaw <= 50 ? tolRaw : 1;
    const powerWatts = Number.isFinite(pwrRaw) && pwrRaw > 0 ? pwrRaw : 0.25;
    const quantity = Number.isFinite(qtyRaw) && qtyRaw > 0 ? Math.floor(qtyRaw) : 1;
    const packageType = PACKAGE_TYPES.includes(pkgRaw) ? pkgRaw : 'other';

    items.push({
      id: createStockId(),
      ohms,
      tolerancePercent,
      powerWatts,
      quantity,
      packageType,
      note,
      updatedAt: now,
    });
  }

  return { items, skippedRows, errors };
}

export function normalizeStockItem(partial: Partial<StockItem>): StockItem | null {
  if (!partial.ohms || !Number.isFinite(partial.ohms) || partial.ohms <= 0) return null;
  const quantity = partial.quantity !== undefined ? Math.floor(partial.quantity) : 1;
  if (!Number.isFinite(quantity) || quantity < 0) return null;

  return {
    id: partial.id || createStockId(),
    ohms: partial.ohms,
    tolerancePercent:
      partial.tolerancePercent !== undefined && Number.isFinite(partial.tolerancePercent) && partial.tolerancePercent >= 0
        ? partial.tolerancePercent
        : 1,
    powerWatts:
      partial.powerWatts !== undefined && Number.isFinite(partial.powerWatts) && partial.powerWatts > 0
        ? partial.powerWatts
        : 0.25,
    quantity,
    packageType:
      partial.packageType && PACKAGE_TYPES.includes(partial.packageType)
        ? partial.packageType
        : 'THT-1/4W',
    note: partial.note ?? '',
    updatedAt: new Date().toISOString(),
  };
}
