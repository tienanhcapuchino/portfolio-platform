/** Runtime configuration of the web, read from the environment when it is needed (so tests can set it). */

export const LOCALES = ['en', 'vi'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

export function isLocale(value: string | null | undefined): value is Locale {
  return value === 'en' || value === 'vi';
}

const truthy = (value: string | undefined) => value === 'true' || value === '1';

/** Blog, contact and RSS exist only when switched on (PS16); U7 and U8 switch them on. */
export interface Features {
  readonly blog: boolean;
  readonly contact: boolean;
  readonly rss: boolean;
}

export function features(): Features {
  return {
    blog: truthy(process.env.FEATURE_BLOG),
    // The form cannot work without the key of its bot check, so both decide (NFR1.3).
    contact: truthy(process.env.FEATURE_CONTACT) && turnstileSiteKey() !== null,
    rss: truthy(process.env.FEATURE_RSS),
  };
}

/** The public site key of Cloudflare Turnstile; null when it is empty or holds other characters. */
export function turnstileSiteKey(): string | null {
  const key = process.env.TURNSTILE_SITE_KEY ?? '';
  return /^[0-9A-Za-z_-]+$/.test(key) ? key : null;
}

/** Contact is asked for but cannot be offered: the flag is on without a usable site key. */
export function contactMisconfigured(): boolean {
  return truthy(process.env.FEATURE_CONTACT) && turnstileSiteKey() === null;
}

/** Where the API is, from inside the Compose network. */
export function apiBaseUrl(): string {
  return (process.env.API_INTERNAL_URL || 'http://localhost:5000').replace(/\/+$/, '');
}

/** The public address of the site, for canonical links and the sitemap (no trailing slash). */
export function siteUrl(): string {
  return (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
}

/** Name used when the profile has no name in the language of the page. */
export function defaultSiteName(): string {
  return process.env.SITE_NAME || 'Portfolio';
}

/** Slug of the case study that tells how this site runs (PS19). */
export function productionCaseStudySlug(): string {
  return process.env.PRODUCTION_CASE_STUDY_SLUG || 'portfolio-platform';
}

/** Address of a public status page (https only), or null: without one the home page shows no uptime line. */
export function statusPageUrl(): string | null {
  const value = process.env.STATUS_PAGE_URL?.trim() ?? '';
  return /^https:\/\/[^\s]+$/.test(value) ? value : null;
}

export interface UmamiConfig {
  readonly websiteId: string;
  readonly origin: string;
  readonly scriptUrl: string;
}

/** Umami is switched on only when both the website id and the address of its script are set (PS27). */
export function umami(): UmamiConfig | null {
  const websiteId = process.env.UMAMI_WEBSITE_ID?.trim();
  const rawOrigin = process.env.UMAMI_SCRIPT_ORIGIN?.trim();
  if (!websiteId || !rawOrigin) {
    return null;
  }
  try {
    const url = new URL(rawOrigin);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null;
    }
    return { websiteId, origin: url.origin, scriptUrl: `${url.origin}/script.js` };
  } catch {
    return null;
  }
}

/** Hosts that may reach /internal/* (the Compose name of the web and the local addresses). */
export function internalHosts(): string[] {
  return (process.env.INTERNAL_HOSTS || 'web,localhost,127.0.0.1')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
}

/** The e2e and Lighthouse stacks have no tunnel, so the web hands /api/public/* on to the API. */
export function proxyPublicApi(): boolean {
  return truthy(process.env.PROXY_PUBLIC_API);
}
