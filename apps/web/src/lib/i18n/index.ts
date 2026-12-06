import type { Locale } from '@/lib/config';
import { en, type MessageKey } from '@/lib/i18n/en';
import { vi } from '@/lib/i18n/vi';

export type { MessageKey };

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, vi };

export type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

/** A function that gives the text of a key in the language, with `{name}` replaced from `values`. */
export function translator(locale: Locale): Translate {
  const dictionary = dictionaries[locale];
  return (key, values) => {
    const text = dictionary[key];
    if (!values) {
      return text;
    }
    return text.replace(/\{(\w+)\}/g, (match, name: string) =>
      name in values ? String(values[name]) : match,
    );
  };
}

export function languageName(locale: Locale, inLocale: Locale): string {
  return translator(inLocale)(locale === 'en' ? 'lang.en' : 'lang.vi');
}

export function messageKeys(locale: Locale): string[] {
  return Object.keys(dictionaries[locale]).sort();
}
