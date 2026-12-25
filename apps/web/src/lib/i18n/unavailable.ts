import type { Locale } from '@/lib/config';

/**
 * The words of the notice for a page that cannot be built. They have a file of their own because the error page runs in the
 * browser: from the dictionaries it would bring every text of both languages into the script of every page.
 */
export const UNAVAILABLE: Record<Locale, { readonly title: string; readonly body: string }> = {
  en: {
    title: 'This page is temporarily unavailable',
    body: 'The page could not be loaded. Please try again later.',
  },
  vi: {
    title: 'Trang tạm thời không tải được',
    body: 'Trang tạm thời không tải được, thử lại sau.',
  },
};
