import React, { useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import {
  PACKAGE_TYPES,
  type PackageType,
  exportStockToCsv,
  importStockFromCsv,
} from '../core/stock';
import { downloadCsv } from '../core/export';
import { formatResistance, parseResistance } from '../core/units';
import { AlertBox, Badge, FieldLabel, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';
import { useAppState } from '../storage/state';

export const StockPage: React.FC = () => {
  const { t } = useI18n();
  const { stock, addStockItem, updateStockItem, deleteStockItem, mergeStockItems, resetStockToStarter, setStock } =
    useAppState();
  const fileRef = useRef<HTMLInputElement>(null);

  const [valueStr, setValueStr] = useState('');
  const [tolStr, setTolStr] = useState('1');
  const [powerStr, setPowerStr] = useState('0.25');
  const [qtyStr, setQtyStr] = useState('10');
  const [pkg, setPkg] = useState<PackageType>('THT-1/4W');
  const [note, setNote] = useState('');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ variant: 'success' | 'warning' | 'danger'; msg: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...stock].sort((a, b) => a.ohms - b.ohms);
    if (!q) return sorted;
    return sorted.filter(
      (item) =>
        formatResistance(item.ohms).toLowerCase().includes(q) ||
        String(item.ohms).includes(q) ||
        item.packageType.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q),
    );
  }, [stock, search]);

  const totalPieces = useMemo(() => stock.reduce((acc, s) => acc + s.quantity, 0), [stock]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const ohms = parseResistance(valueStr);
    const tol = Number(tolStr.replace(',', '.'));
    const pwr = Number(powerStr.replace(',', '.'));
    const qty = Math.floor(Number(qtyStr));

    if (!Number.isFinite(ohms) || ohms <= 0 || !Number.isFinite(qty) || qty < 0) {
      setFeedback({ variant: 'danger', msg: t.common.invalidValue });
      return;
    }

    const ok = addStockItem({
      ohms,
      tolerancePercent: Number.isFinite(tol) ? tol : 1,
      powerWatts: Number.isFinite(pwr) && pwr > 0 ? pwr : 0.25,
      quantity: qty,
      packageType: pkg,
      note: note.trim(),
    });
    if (ok) {
      setValueStr('');
      setNote('');
      setFeedback(null);
    }
  };

  const handleCsvExport = () => {
    downloadCsv('direnclab-stock.csv', exportStockToCsv(stock));
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importStockFromCsv(text);
      if (res.items.length > 0) {
        mergeStockItems(res.items);
        setFeedback({
          variant: res.skippedRows > 0 ? 'warning' : 'success',
          msg: `${res.items.length} ${t.stock.importSuccess}${res.skippedRows > 0 ? ` (${res.skippedRows} ${t.stock.importSkipped})` : ''}.`,
        });
      } else {
        setFeedback({ variant: 'danger', msg: t.common.invalidValue });
      }
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.stock.title}
        subtitle={t.stock.subtitle}
        actions={
          <>
            <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={handleCsvImport} className="hidden" />
            <button type="button" onClick={() => fileRef.current?.click()} className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              {t.stock.importCsv}
            </button>
            <button type="button" onClick={handleCsvExport} className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {t.common.exportCsv}
            </button>
            <button type="button" onClick={resetStockToStarter} className="dl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              {t.stock.loadStarter}
            </button>
          </>
        }
      />

      {feedback && <AlertBox variant={feedback.variant}>{feedback.msg}</AlertBox>}

      {/* Add Form */}
      <form onSubmit={handleAdd} className="dl-card p-5 space-y-4">
        <h2 className="text-sm font-semibold">{t.stock.addTitle}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <FieldLabel htmlFor="stk-val">{t.common.resistance}</FieldLabel>
            <input id="stk-val" type="text" value={valueStr} onChange={(e) => setValueStr(e.target.value)} className="dl-input w-full px-3 py-2 text-xs font-mono-num" placeholder={t.stock.valuePlaceholder} required />
          </div>
          <div>
            <FieldLabel htmlFor="stk-tol">{`${t.common.tolerance} (%)`}</FieldLabel>
            <input id="stk-tol" type="text" value={tolStr} onChange={(e) => setTolStr(e.target.value)} className="dl-input w-full px-3 py-2 text-xs font-mono-num" />
          </div>
          <div>
            <FieldLabel htmlFor="stk-pwr">{`${t.common.power} (W)`}</FieldLabel>
            <input id="stk-pwr" type="text" value={powerStr} onChange={(e) => setPowerStr(e.target.value)} className="dl-input w-full px-3 py-2 text-xs font-mono-num" />
          </div>
          <div>
            <FieldLabel htmlFor="stk-qty">{t.common.quantity}</FieldLabel>
            <input id="stk-qty" type="number" min="0" value={qtyStr} onChange={(e) => setQtyStr(e.target.value)} className="dl-input w-full px-3 py-2 text-xs font-mono-num" />
          </div>
          <div>
            <FieldLabel htmlFor="stk-pkg">{t.common.package}</FieldLabel>
            <select id="stk-pkg" value={pkg} onChange={(e) => setPkg(e.target.value as PackageType)} className="dl-input w-full px-2.5 py-2 text-xs font-mono-num">
              {PACKAGE_TYPES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="stk-note">{t.common.note}</FieldLabel>
            <input id="stk-note" type="text" value={note} onChange={(e) => setNote(e.target.value)} className="dl-input w-full px-3 py-2 text-xs" placeholder={t.stock.notePlaceholder} />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="dl-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            {t.common.add}
          </button>
        </div>
      </form>

      {/* Inventory Table */}
      <div className="dl-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.stock.searchPlaceholder}
            className="dl-input px-3 py-2 text-xs w-full sm:w-64"
          />
          <div className="flex items-center gap-3 text-xs font-mono-num" style={{ color: 'var(--dl-ink-muted)' }}>
            <span>{`${stock.length} ${t.stock.summary} ${totalPieces} ${t.stock.totalQty}`}</span>
            {stock.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(t.stock.confirmClear)) setStock([]);
                }}
                className="underline cursor-pointer"
                style={{ color: 'var(--dl-danger)' }}
              >
                {t.stock.clearAll}
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-8 text-center text-xs" style={{ color: 'var(--dl-ink-muted)' }}>
            {t.stock.empty}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b text-left" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-ink-muted)' }}>
                  <th className="py-2 pr-3">{t.common.resistance}</th>
                  <th className="py-2 pr-3">{t.common.tolerance}</th>
                  <th className="py-2 pr-3">{t.common.power}</th>
                  <th className="py-2 pr-3">{t.common.quantity}</th>
                  <th className="py-2 pr-3">{t.common.package}</th>
                  <th className="py-2 pr-3">{t.common.note}</th>
                  <th className="py-2 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--dl-border)' }}>
                    <td className="py-2 pr-3 font-mono-num font-semibold" style={{ color: 'var(--dl-accent)' }}>
                      {formatResistance(item.ohms)}
                    </td>
                    <td className="py-2 pr-3 font-mono-num">{`±${item.tolerancePercent}%`}</td>
                    <td className="py-2 pr-3 font-mono-num">{`${item.powerWatts} W`}</td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        min="0"
                        value={item.quantity}
                        onChange={(e) =>
                          updateStockItem(item.id, { quantity: Math.max(0, Math.floor(Number(e.target.value) || 0)) })
                        }
                        className="dl-input w-20 px-2 py-1 text-xs font-mono-num"
                        aria-label={`${formatResistance(item.ohms)} quantity`}
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Badge>{item.packageType}</Badge>
                    </td>
                    <td className="py-2 pr-3 max-w-[180px] truncate" style={{ color: 'var(--dl-ink-muted)' }}>
                      {item.note || '—'}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => deleteStockItem(item.id)}
                        className="p-1 rounded hover:opacity-80"
                        style={{ color: 'var(--dl-danger)' }}
                        aria-label={t.common.remove}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
