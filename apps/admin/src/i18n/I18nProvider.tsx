import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { dictionaries } from './messages';
import type { Lang, MessageKey } from './messages';

/** The only thing the admin keeps in the browser at U1 (BR7.2). No password, no code. */
export const LANGUAGE_STORAGE_KEY = 'pf-admin-lang';

/** The remembered choice, else the browser language: Vietnamese for "vi…", English for everything else (BR7.1). */
export function detectLanguage(stored: string | null, browserLanguage: string | undefined): Lang {
  if (stored === 'vi' || stored === 'en') {
    return stored;
  }
  return browserLanguage?.toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

function readStored(): string | null {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStored(lang: Lang): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // A browser that refuses storage still switches the language for this visit.
  }
}

export interface I18n {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey, values?: Record<string, string>) => string;
  /** The text of a stable error code; an unknown code gets the generic text (BR7.3). */
  errorText: (code: string | undefined) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() =>
    detectLanguage(readStored(), window.navigator.language),
  );

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    writeStored(next);
    setLangState(next);
  }, []);

  const value = useMemo<I18n>(() => {
    const dictionary = dictionaries[lang];
    const t = (key: MessageKey, values: Record<string, string> = {}) =>
      Object.entries(values).reduce(
        // A function: a value typed by a visitor (a sender's name) is put in as it is, "$&" included.
        (text, [name, replacement]) => text.replaceAll(`{${name}}`, () => replacement),
        dictionary[key],
      );
    const errorText = (code: string | undefined) => {
      const key = `error.${code ?? ''}`;
      return key in dictionary ? dictionary[key as MessageKey] : dictionary['error.generic'];
    };
    return { lang, setLang, t, errorText };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error('useI18n needs an I18nProvider above it.');
  }
  return value;
}
