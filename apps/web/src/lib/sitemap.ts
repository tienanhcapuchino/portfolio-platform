import type { ProjectSummary } from '@portfolio/api-client';
import { LOCALES, features, type Locale } from '@/lib/config';
import { pick } from '@/lib/content/localized';
import { localizedPath } from '@/lib/locale-path';

const escapeXml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface SitemapEntry {
  readonly path: string;
  readonly locales: readonly Locale[];
  readonly lastModified?: string;
}

/** One `<url>` per language of an item, each with the links to all of its languages (PS26). */
export function renderSitemap(entries: readonly SitemapEntry[], base: string): string {
  const urls: string[] = [];
  for (const entry of entries) {
    const alternates =
      entry.locales.length > 1
        ? [...entry.locales, 'x-default' as const]
            .map((language) => {
              const target = language === 'x-default' ? 'en' : language;
              return `<xhtml:link rel="alternate" hreflang="${language}" href="${escapeXml(base + localizedPath(target, entry.path))}"/>`;
            })
            .join('')
        : '';
    const lastmod = entry.lastModified ? `<lastmod>${escapeXml(entry.lastModified)}</lastmod>` : '';
    for (const locale of entry.locales) {
      urls.push(
        `<url><loc>${escapeXml(base + localizedPath(locale, entry.path))}</loc>${lastmod}${alternates}</url>`,
      );
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>\n`;
}

/** The pages of the site, and each project in the languages it has. */
export function sitemapEntries(
  projects: readonly ProjectSummary[],
  privacy: readonly Locale[] = [],
): SitemapEntry[] {
  const entries: SitemapEntry[] = [
    { path: '/', locales: LOCALES },
    { path: '/projects', locales: LOCALES },
    { path: '/cv', locales: LOCALES },
    { path: '/privacy', locales: privacy },
  ];
  if (features().blog) {
    entries.push({ path: '/blog', locales: LOCALES });
  }
  if (features().contact) {
    entries.push({ path: '/contact', locales: LOCALES });
  }
  for (const project of projects) {
    const locales = LOCALES.filter((locale) => pick(project.title, locale) !== null);
    if (locales.length > 0) {
      entries.push({
        path: `/projects/${project.slug}`,
        locales,
        lastModified: project.publishedAt,
      });
    }
  }
  return entries;
}
