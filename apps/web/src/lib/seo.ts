import type { Metadata } from 'next';
import { LOCALES, siteUrl, type Locale } from '@/lib/config';
import { localizedPath } from '@/lib/locale-path';

export const DESCRIPTION_MAX = 160;
/* A whole sentence shorter than this says too little to stand for the page. */
const SENTENCE_MIN = 70;
/* A description cut between words does not stop on a word that only joins it to what was cut off (11c). */
const JOINING = new Set(
  'and or with of for on to the a an in và hoặc với của cho trên để các'.split(' '),
);
const TRAILING_MARKS = /[\s,;:.!?([\-–—/&+]+$/;

/** Takes the marks and the joining words off the end, as long as there are any; a text of such words alone keeps the first. */
function trimEnd(words: string): string {
  let rest = words.replace(TRAILING_MARKS, '');
  for (let blank = rest.lastIndexOf(' '); blank > 0; blank = rest.lastIndexOf(' ')) {
    if (
      !JOINING.has(
        rest
          .slice(blank + 1)
          .normalize('NFC')
          .toLowerCase(),
      )
    ) {
      break;
    }
    rest = rest.slice(0, blank).replace(TRAILING_MARKS, '');
  }
  return rest;
}

/**
 * Collapses blanks and cuts to the limit (PS26): after the last whole sentence that fits, else after the last whole word with an
 * ellipsis. A word is cut only when the text has no blank to cut at.
 */
export function truncateDescription(text: string, max: number = DESCRIPTION_MAX): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) {
    return clean;
  }
  // The end of a sentence is a mark with a blank after it: the point of "tienanh2709.id.vn" or of ".NET" is not one.
  const ends = [...clean.slice(0, max + 1).matchAll(/[.!?](?= )/g)]
    .map((match) => match.index + 1)
    .filter((end) => end <= max);
  const sentence = ends.at(-1);
  if (sentence !== undefined && sentence >= SENTENCE_MIN) {
    return clean.slice(0, sentence);
  }
  // One place is kept for the ellipsis; the blank right after the last word that fits counts.
  const blank = clean.lastIndexOf(' ', max - 1);
  const words = clean.slice(0, blank > 0 ? blank : max - 1);
  return `${trimEnd(words)}…`;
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

/** The picture a shared link shows: a path of the media library and its text; `wide` for a cover (a large card), else a square one. */
export interface ShareImage {
  readonly publicPath: string;
  readonly alt?: string | null;
  readonly wide?: boolean;
}

const OPEN_GRAPH_LOCALE: Record<Locale, string> = { en: 'en_US', vi: 'vi_VN' };

/** The title of a tab: the page, then the name of the site ("Dự án · Tên"). */
export function tabTitle(label: string, name: string): string {
  return `${label} · ${name}`;
}

export interface PageMetadata {
  readonly locale: Locale;
  /** A language independent path such as `/projects/x`. */
  readonly path: string;
  readonly title: string;
  readonly description: string;
  /** The languages the item exists in; with both, the alternate links are written (PS26). */
  readonly available?: readonly Locale[];
  readonly noindex?: boolean;
  /** The picture of a shared link; without one the card is a plain summary. */
  readonly image?: ShareImage | null;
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
  image = null,
}: PageMetadata): Metadata {
  const languages: Record<string, string> = {};
  if (LOCALES.every((language) => available.includes(language))) {
    for (const language of LOCALES) {
      languages[language] = absoluteUrl(localizedPath(language, path));
    }
    languages['x-default'] = absoluteUrl(localizedPath('en', path));
  }
  const canonical = absoluteUrl(localizedPath(locale, path));
  const shortDescription = truncateDescription(description);
  const pictures = image
    ? [{ url: absoluteUrl(image.publicPath), ...(image.alt ? { alt: image.alt } : {}) }]
    : [];
  return {
    title: { absolute: title },
    description: shortDescription,
    openGraph: {
      type: 'website',
      url: canonical,
      title,
      description: shortDescription,
      locale: OPEN_GRAPH_LOCALE[locale],
      ...(Object.keys(languages).length > 0
        ? {
            alternateLocale: LOCALES.filter((language) => language !== locale).map(
              (language) => OPEN_GRAPH_LOCALE[language],
            ),
          }
        : {}),
      ...(pictures.length > 0 ? { images: pictures } : {}),
    },
    twitter: {
      card: image?.wide ? 'summary_large_image' : 'summary',
      title,
      description: shortDescription,
      ...(pictures.length > 0 ? { images: pictures } : {}),
    },
    alternates: {
      canonical,
      ...(Object.keys(languages).length > 0 ? { languages } : {}),
    },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
