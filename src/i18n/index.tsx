import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Locale, Reason } from '../types/index.ts';
import { en, type Dictionary } from './en.ts';
import { tr } from './tr.ts';

export const dictionaries: Record<Locale, Dictionary> = { en, tr };
const STORAGE_KEY = 'rebite.locale';

/** Replace {{name}} placeholders. */
export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => (k in params ? String(params[k]) : `{{${k}}}`));
}

/** Look up a dotted key like "auth.errors.invalidEmail". Falls back to English, then the key. */
export function translate(locale: Locale, key: string, params?: Record<string, string | number>): string {
  const lookup = (dict: unknown): string | undefined => {
    let cur: unknown = dict;
    for (const part of key.split('.')) {
      if (cur && typeof cur === 'object' && part in (cur as object)) cur = (cur as Record<string, unknown>)[part];
      else return undefined;
    }
    return typeof cur === 'string' ? cur : undefined;
  };
  return interpolate(lookup(dictionaries[locale]) ?? lookup(en) ?? key, params);
}

export function formatReason(locale: Locale, r: Reason): string {
  const dict = dictionaries[locale].reasons;
  const tpl = dict[r.key] ?? en.reasons[r.key] ?? r.key;
  return interpolate(tpl, r.params);
}

export function deviceLocale(): Locale {
  const code = getLocales()[0]?.languageCode ?? 'en';
  return code === 'tr' ? 'tr' : 'en';
}

interface I18nValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  reason: (r: Reason) => string;
  dict: Dictionary;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(deviceLocale());

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => {
        if (v === 'en' || v === 'tr') setLocaleState(v);
      })
      .catch(() => {}); // storage unavailable: keep device language
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    AsyncStorage.setItem(STORAGE_KEY, l).catch(() => {});
  }, []);

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      setLocale,
      t: (key, params) => translate(locale, key, params),
      reason: (r) => formatReason(locale, r),
      dict: dictionaries[locale],
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
