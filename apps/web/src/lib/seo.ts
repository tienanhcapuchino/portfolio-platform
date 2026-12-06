import type { Metadata } from 'next';
import { LOCALES, siteUrl, type Locale } from '@/lib/config';
import { localizedPath } from '@/lib/locale-path';

export const DESCRIPTION_MAX = 160;

/** Collapses blanks and cuts to the limit with an ellipsis (PS26). */
export function truncateDescription(text: string, max: number = DESCRIPTION_MAX): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) {
    return clean;
  }
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

/** The first paragraph of Markdown as plain text, for a description when nothing better exists (PS26). */
export function firstParagraph(markdown: string | null | undefined): string | null {
  if (!markdown) {
    return null;
  }
  let inFence = false;
  const paragraph: string[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      continue;
    }
    const text = line.trim();
    if (text === '' || /^(#{1,6}\s|[-*+]\s|>|\||!\[)/.test(text) || /^\d+\.\s/.test(text)) {
      if (paragraph.length > 0) {
        break;
      }
      continue;
    }
    paragraph.push(text);
  }
  if (paragraph.length === 0) {
    return null;
  }
  const plain = paragraph
    .join(' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim();
  return plain === '' ? null : plain;
}

export const absoluteUrl = (path: string): string => `${siteUrl()}${path}`;

export interface PageMetadata {
  readonly locale: Locale;
  /** A language independent path such as `/projects/x`. */
  readonly path: string;
  readonly title: string;
  readonly description: string;
  /** The languages the item exists in; with both, the alternate links are written (PS26). */
  readonly available?: readonly Locale[];
  readonly noindex?: boolean;
}

/**
 * Title, description, canonical (never with `utm_*` or `tag`: it is built from the path alone)
 * and the alternate links when the item has both languages.
 */
export function buildMetadata({
  locale,
  path,
  title,
  description,
  available = [locale],
  noindex = false,
}: PageMetadata): Metadata {
  const languages: Record<string, string> = {};
  if (LOCALES.every((language) => available.includes(language))) {
    for (const language of LOCALES) {
      languages[language] = absoluteUrl(localizedPath(language, path));
    }
    languages['x-default'] = absoluteUrl(localizedPath('en', path));
  }
  return {
    title: { absolute: title },
    description: truncateDescription(description),
    alternates: {
      canonical: absoluteUrl(localizedPath(locale, path)),
      ...(Object.keys(languages).length > 0 ? { languages } : {}),
    },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
