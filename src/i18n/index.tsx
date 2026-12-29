import React, { createContext, useContext } from 'react';
import { tr, type TranslationDict } from './tr';
import { en } from './en';
import { useAppState } from '../storage/state';

interface I18nContextValue {
  lang: 'tr' | 'en';
  t: TranslationDict;
  toggleLanguage: () => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, updateSettings } = useAppState();
  const t = settings.language === 'tr' ? tr : en;
  const toggleLanguage = () =>
    updateSettings({ language: settings.language === 'tr' ? 'en' : 'tr' });

  return (
    <I18nContext.Provider value={{ lang: settings.language, t, toggleLanguage }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
