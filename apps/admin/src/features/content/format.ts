import type { Lang } from '@/i18n/messages';

/** A date of the API in the language of the admin; an empty text when it is missing or not a date. */
export function formatDate(iso: string | null | undefined, lang: Lang): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { timeZone: 'UTC' });
}

/** "2024-03" as a month and year; the text itself when it does not have that shape. */
export function formatMonth(month: string | null | undefined): string {
  if (!month) {
    return '';
  }
  const match = /^(\d{4})-(\d{2})/.exec(month);
  if (!match) {
    return month;
  }
  return `${match[2]}/${match[1]}`;
}
