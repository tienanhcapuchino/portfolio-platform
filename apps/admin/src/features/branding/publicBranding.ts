import type { PublicBranding, PublicImage, PublicSiteBranding } from '@portfolio/api-client';
import { defaultThemeId, isThemeId, type ThemeId } from '@portfolio/design-tokens';
import type { Lang } from '@/i18n/messages';
import type { RuntimeConfig } from '@/lib/config';

/** How long the admin waits for the public look of the site: the login page must never wait on it (D-P4). */
export const PUBLIC_BRANDING_TIMEOUT_MS = 1500;

/** The theme of a site as a known id; anything else is the default theme, never CSS (BR24.4). */
export function themeOf(site: Pick<PublicSiteBranding, 'theme'> | null | undefined): ThemeId {
  return site && isThemeId(site.theme) ? site.theme : defaultThemeId;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A path of this site: never an address of another host and never a script. */
const SAFE_PATH = /^\/(?!\/)[^\s\\]*$/;
const MAX_EDGE = 20_000;
const isEdge = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= MAX_EDGE;

function imageOf(value: unknown): PublicImage | null {
  if (!isRecord(value)) {
    return null;
  }
  const { path, width, height, alt } = value;
  if (typeof path !== 'string' || !SAFE_PATH.test(path) || !isEdge(width) || !isEdge(height)) {
    return null;
  }
  if (alt !== null && alt !== undefined && typeof alt !== 'string') {
    return null;
  }
  return { path, width, height, alt: typeof alt === 'string' ? alt : null };
}

type Parsed<T> = { ok: true; value: T } | { ok: false };

function siteOf(value: unknown): Parsed<PublicSiteBranding> {
  if (!isRecord(value) || typeof value.theme !== 'string') {
    return { ok: false };
  }
  const logo = value.logo;
  if (logo === null || logo === undefined) {
    return { ok: true, value: { theme: value.theme, logo: null } };
  }
  if (!isRecord(logo)) {
    return { ok: false };
  }
  const light = imageOf(logo.light);
  const dark = logo.dark === null || logo.dark === undefined ? null : imageOf(logo.dark);
  if (!light || (logo.dark !== null && logo.dark !== undefined && !dark)) {
    return { ok: false };
  }
  return { ok: true, value: { theme: value.theme, logo: { light, dark } } };
}

/**
 * Checks an answer of `GET /api/public/branding` against the schema (C11) and copies only its fields, or gives null
 * when it does not match: the admin then uses the defaults and says nothing (BR27.2).
 */
export function parsePublicBranding(value: unknown): PublicBranding | null {
  if (!isRecord(value)) {
    return null;
  }
  const { siteName, copyrightText, logoDisplayMode, favicon } = value;
  if (typeof siteName !== 'string' || siteName.trim() === '') {
    return null;
  }
  if (copyrightText !== null && copyrightText !== undefined && typeof copyrightText !== 'string') {
    return null;
  }
  if (logoDisplayMode !== 'besideName' && logoDisplayMode !== 'replacesName') {
    return null;
  }
  const faviconImage = favicon === null || favicon === undefined ? null : imageOf(favicon);
  const publicSite = siteOf(value.public);
  const adminSite = siteOf(value.admin);
  if ((favicon !== null && favicon !== undefined && !faviconImage) || !publicSite.ok) {
    return null;
  }
  if (!adminSite.ok) {
    return null;
  }
  return {
    siteName,
    copyrightText: typeof copyrightText === 'string' ? copyrightText : null,
    logoDisplayMode,
    favicon: faviconImage,
    public: publicSite.value,
    admin: adminSite.value,
  };
}

/** The address of the API for images and the public read: the origin that serves the admin unless the config says otherwise. */
export function apiBaseOf(config: RuntimeConfig, origin: string = window.location.origin): string {
  return new URL(config.apiUrl, origin).href.replace(/\/$/, '');
}

export interface ReadOptions {
  /** Ask the server again instead of taking the answer of the browser cache (after a save, so the sidebar changes at once). */
  readonly fresh?: boolean;
  readonly fetchImpl?: typeof fetch;
}

/**
 * Reads the look of the site for the sidebar and the login page. It is a plain read of a public endpoint: no cookie
 * goes with it (D-S11), it waits 1.5 seconds at most, and it must answer JSON. Whatever else happens (a failure, a wait
 * over the limit, a 5xx, a page of a proxy, a body that is not the schema) the answer is null, never an error (BR27.2).
 */
export async function readPublicBranding(
  config: RuntimeConfig,
  lang: Lang,
  options: ReadOptions = {},
): Promise<PublicBranding | null> {
  const send = options.fetchImpl ?? ((input, init) => fetch(input, init));
  try {
    // A fresh read also changes the address: `cache: 'reload'` passes the cache of the browser only, and the answer may be
    // kept for 60 s by a proxy or Cloudflare in between.
    const fresh = options.fresh ? `&fresh=${Date.now()}` : '';
    const response = await send(`${apiBaseOf(config)}/api/public/branding?lang=${lang}${fresh}`, {
      credentials: 'omit',
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(PUBLIC_BRANDING_TIMEOUT_MS),
      ...(options.fresh ? { cache: 'reload' as const } : {}),
    });
    if (!response.ok || !/json/i.test(response.headers.get('content-type') ?? '')) {
      return null;
    }
    return parsePublicBranding(await response.json());
  } catch {
    return null;
  }
}
