import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { E_SERIES_NAMES, type ESeriesName } from '../core/eSeries';
import { downloadJson } from '../core/export';
import { AlertBox, FieldLabel, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';
import { useAppState } from '../storage/state';

export const SettingsPage: React.FC = () => {
  const { t } = useI18n();
  const { settings, updateSettings, exportProjectBundle, importProjectBundle, resetAllData } = useAppState();
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ variant: 'success' | 'danger'; text: string } | null>(null);

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      const ok = importProjectBundle(parsed);
      setNotice({
        variant: ok ? 'success' : 'danger',
        text: ok ? t.settings.importOk : t.settings.importErr,
      });
    } catch {
      setNotice({ variant: 'danger', text: t.settings.importErr });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} />

      {notice && <AlertBox variant={notice.variant}>{notice.text}</AlertBox>}

      <div className="dl-card p-5 space-y-4">
        <h2 className="text-sm font-semibold">{t.settings.appearance}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel htmlFor="set-theme">{t.settings.theme}</FieldLabel>
            <select
              id="set-theme"
              value={settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as 'dark' | 'light' })}
              className="dl-input w-full px-3 py-2 text-sm"
            >
              <option value="dark">{t.app.themeDark}</option>
              <option value="light">{t.app.themeLight}</option>
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="set-lang">{t.settings.language}</FieldLabel>
            <select
              id="set-lang"
              value={settings.language}
              onChange={(e) => updateSettings({ language: e.target.value as 'tr' | 'en' })}
              className="dl-input w-full px-3 py-2 text-sm"
            >
              <option value="tr">Türkçe</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
      </div>

      <div className="dl-card p-5 space-y-4">
        <h2 className="text-sm font-semibold">{t.settings.defaults}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <FieldLabel htmlFor="set-series">{t.settings.defaultSeries}</FieldLabel>
            <select
              id="set-series"
              value={settings.defaultSeries}
              onChange={(e) => updateSettings({ defaultSeries: e.target.value as ESeriesName })}
              className="dl-input w-full px-3 py-2 text-sm font-mono-num"
            >
              {E_SERIES_NAMES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="set-reserve">{t.settings.defaultReserve}</FieldLabel>
            <input
              id="set-reserve"
              type="number"
              min="0"
              max="90"
              value={settings.defaultPowerReservePercent}
              onChange={(e) => updateSettings({ defaultPowerReservePercent: Number(e.target.value) })}
              className="dl-input w-full px-3 py-2 text-sm font-mono-num"
            />
          </div>
          <div>
            <FieldLabel htmlFor="set-tol">{t.settings.defaultTol}</FieldLabel>
            <input
              id="set-tol"
              type="number"
              min="0"
              max="20"
              step="0.1"
              value={settings.defaultTolerancePercent}
              onChange={(e) => updateSettings({ defaultTolerancePercent: Number(e.target.value) })}
              className="dl-input w-full px-3 py-2 text-sm font-mono-num"
            />
          </div>
          <div>
            <FieldLabel htmlFor="set-vin">{t.settings.defaultVin}</FieldLabel>
            <input
              id="set-vin"
              type="number"
              min="0.5"
              step="0.1"
              value={settings.defaultSupplyVoltage}
              onChange={(e) => updateSettings({ defaultSupplyVoltage: Number(e.target.value) })}
              className="dl-input w-full px-3 py-2 text-sm font-mono-num"
            />
          </div>
        </div>
      </div>

      <div className="dl-card p-5 space-y-4">
        <h2 className="text-sm font-semibold">{t.settings.backup}</h2>
        <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => downloadJson('direnclab-project.json', exportProjectBundle())}
            className="dl-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            {t.settings.exportProject}
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="dl-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            {t.settings.importProject}
          </button>
        </div>
      </div>

      <div className="dl-card p-5 space-y-3">
        <h2 className="text-sm font-semibold">{t.settings.dangerZone}</h2>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t.settings.resetConfirm)) {
              void resetAllData();
            }
          }}
          className="px-4 py-2 rounded-lg text-xs font-medium border inline-flex items-center gap-2 cursor-pointer"
          style={{ borderColor: 'var(--dl-danger)', color: 'var(--dl-danger)' }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t.settings.resetAll}
        </button>
      </div>

      <div className="dl-card p-5 space-y-2">
        <h2 className="text-sm font-semibold">{t.settings.about}</h2>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--dl-ink-muted)' }}>
          {t.settings.aboutText}
        </p>
      </div>
    </div>
  );
};
