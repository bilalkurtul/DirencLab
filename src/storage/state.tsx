import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { type ESeriesName } from '../core/eSeries';
import { type StockItem, getDefaultStarterStock, normalizeStockItem } from '../core/stock';
import { loadPersisted, savePersisted, clearPersisted } from './db';

export type ThemeMode = 'dark' | 'light';
export type LangCode = 'tr' | 'en';

export interface AppSettings {
  theme: ThemeMode;
  language: LangCode;
  defaultSeries: ESeriesName;
  defaultPowerReservePercent: number;
  defaultTolerancePercent: number;
  defaultSupplyVoltage: number;
}

export interface SavedOptimization {
  id: string;
  createdAt: string;
  targetOhms: number;
  expression: string;
  equivalentOhms: number;
  errorPercent: number;
  componentCount: number;
  topology: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'tr',
  defaultSeries: 'E24',
  defaultPowerReservePercent: 50,
  defaultTolerancePercent: 1,
  defaultSupplyVoltage: 5,
};

interface AppStateContextValue {
  ready: boolean;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  stock: StockItem[];
  setStock: React.Dispatch<React.SetStateAction<StockItem[]>>;
  addStockItem: (item: Partial<StockItem>) => boolean;
  updateStockItem: (id: string, patch: Partial<StockItem>) => void;
  deleteStockItem: (id: string) => void;
  mergeStockItems: (items: StockItem[]) => void;
  resetStockToStarter: () => void;
  savedOptimizations: SavedOptimization[];
  saveOptimization: (entry: Omit<SavedOptimization, 'id' | 'createdAt'>) => void;
  deleteSavedOptimization: (id: string) => void;
  exportProjectBundle: () => Record<string, unknown>;
  importProjectBundle: (raw: unknown) => boolean;
  resetAllData: () => Promise<void>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [stock, setStock] = useState<StockItem[]>(() => getDefaultStarterStock());
  const [savedOptimizations, setSavedOptimizations] = useState<SavedOptimization[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [persistedSettings, persistedStock, persistedHistory] = await Promise.all([
        loadPersisted<AppSettings | null>('settings', null),
        loadPersisted<StockItem[] | null>('stock', null),
        loadPersisted<SavedOptimization[]>('history', []),
      ]);
      if (!active) return;

      if (persistedSettings) {
        setSettings({ ...DEFAULT_SETTINGS, ...persistedSettings });
      }
      if (Array.isArray(persistedStock)) {
        setStock(persistedStock);
      }
      if (Array.isArray(persistedHistory)) {
        setSavedOptimizations(persistedHistory);
      }
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    document.documentElement.lang = settings.language;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#0b1117' : '#0f766e');
    }
    if (ready) {
      void savePersisted('settings', settings);
    }
  }, [settings, ready]);

  useEffect(() => {
    if (ready) {
      void savePersisted('stock', stock);
    }
  }, [stock, ready]);

  useEffect(() => {
    if (ready) {
      void savePersisted('history', savedOptimizations);
    }
  }, [savedOptimizations, ready]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const addStockItem = useCallback((partial: Partial<StockItem>): boolean => {
    const normalized = normalizeStockItem(partial);
    if (!normalized) return false;
    setStock((prev) => [normalized, ...prev]);
    return true;
  }, []);

  const updateStockItem = useCallback((id: string, patch: Partial<StockItem>) => {
    setStock((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const merged = normalizeStockItem({ ...item, ...patch, id: item.id });
        return merged ?? item;
      }),
    );
  }, []);

  const deleteStockItem = useCallback((id: string) => {
    setStock((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const mergeStockItems = useCallback((incoming: StockItem[]) => {
    setStock((prev) => {
      const next = [...prev];
      for (const item of incoming) {
        const existingIdx = next.findIndex(
          (x) =>
            Math.abs(x.ohms - item.ohms) < Math.max(1e-6, x.ohms * 1e-6) &&
            x.packageType === item.packageType &&
            x.powerWatts === item.powerWatts &&
            x.tolerancePercent === item.tolerancePercent,
        );
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: next[existingIdx].quantity + item.quantity,
            updatedAt: new Date().toISOString(),
          };
        } else {
          next.push(item);
        }
      }
      return next.sort((a, b) => a.ohms - b.ohms);
    });
  }, []);

  const resetStockToStarter = useCallback(() => {
    setStock(getDefaultStarterStock());
  }, []);

  const saveOptimization = useCallback((entry: Omit<SavedOptimization, 'id' | 'createdAt'>) => {
    const record: SavedOptimization = {
      ...entry,
      id: `opt_${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    setSavedOptimizations((prev) => [record, ...prev].slice(0, 30));
  }, []);

  const deleteSavedOptimization = useCallback((id: string) => {
    setSavedOptimizations((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const exportProjectBundle = useCallback(() => {
    return {
      app: 'DirençLab',
      version: '1.0.0',
      author: 'Bilal Kurtul',
      exportedAt: new Date().toISOString(),
      settings,
      stock,
      savedOptimizations,
    };
  }, [settings, stock, savedOptimizations]);

  const importProjectBundle = useCallback((raw: unknown): boolean => {
    if (!raw || typeof raw !== 'object') return false;
    const data = raw as Record<string, unknown>;
    let applied = false;

    if (data.settings && typeof data.settings === 'object') {
      setSettings((prev) => ({ ...prev, ...(data.settings as Partial<AppSettings>) }));
      applied = true;
    }
    if (Array.isArray(data.stock)) {
      const cleanStock = data.stock
        .map((x) => normalizeStockItem(x as Partial<StockItem>))
        .filter((x): x is StockItem => x !== null);
      setStock(cleanStock);
      applied = true;
    }
    if (Array.isArray(data.savedOptimizations)) {
      setSavedOptimizations(data.savedOptimizations as SavedOptimization[]);
      applied = true;
    }
    return applied;
  }, []);

  const resetAllData = useCallback(async () => {
    await clearPersisted();
    setSettings(DEFAULT_SETTINGS);
    setStock(getDefaultStarterStock());
    setSavedOptimizations([]);
  }, []);

  return (
    <AppStateContext.Provider
      value={{
        ready,
        settings,
        updateSettings,
        stock,
        setStock,
        addStockItem,
        updateStockItem,
        deleteStockItem,
        mergeStockItems,
        resetStockToStarter,
        savedOptimizations,
        saveOptimization,
        deleteSavedOptimization,
        exportProjectBundle,
        importProjectBundle,
        resetAllData,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
