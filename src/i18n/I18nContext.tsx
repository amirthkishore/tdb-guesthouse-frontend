import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { appEnv } from '../config/env';
import { en, type TranslationDict } from './en';
import { ml } from './ml';

export type Language = 'en' | 'ml';

const STORAGE_KEY = 'tdb-guesthouse-lang';

function readStoredLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'ml') return saved;
  } catch {
    // Ignore storage access errors in private browsing.
  }
  return appEnv.defaultLanguage;
}

interface I18nContextValue {
  language: Language;
  dateLocale: 'en-IN' | 'ml-IN';
  t: TranslationDict;
  setLanguage: (lang: Language) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readStoredLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage quota or private browsing errors.
    }
  }, [language]);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      dateLocale: language === 'ml' ? 'ml-IN' : 'en-IN',
      t: language === 'ml' ? ml : en,
      setLanguage: setLanguageState,
    }),
    [language]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
