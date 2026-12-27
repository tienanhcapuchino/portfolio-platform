import type { PublicBranding, PublicImage, PublicSiteBranding } from '@portfolio/api-client';
import { defaultThemeId, isThemeId, type ThemeId } from '@portfolio/design-tokens';
import type { BrandLogo } from '@/components/layout/SiteNav';

/** How the logo shows in the header (BR22.4). */
export const LOGO_DISPLAY_MODES = ['besideName', 'replacesName'] as const;
export type LogoDisplayMode = (typeof LOGO_DISPLAY_MODES)[number];

/** The look of the site when no setting can be read: the theme claude, no logo, the default copyright (BR21.5). */
export function defaultBranding(siteName: string): PublicBranding {
  return {
    siteName,
    copyrightText: null,
    logoDisplayMode: 'besideName',
    favicon: null,
    public: { theme: defaultThemeId, logo: null },
    admin: { theme: defaultThemeId, logo: null },
  };
}

/** The theme of a site as a known id; an id the web does not know is the default theme, never CSS. */
export function themeOf(site: Pick<PublicSiteBranding, 'theme'> | null | undefined): ThemeId {
  return site && isThemeId(site.theme) ? site.theme : defaultThemeId;
}

export function displayModeOf(branding: Pick<PublicBranding, 'logoDisplayMode'>): LogoDisplayMode {
  return branding.logoDisplayMode === 'replacesName' ? 'replacesName' : 'besideName';
}

/**
 * The logo of the header of the public site (BR22.1 has been decided by the API: it sends the
 * logo of the public site), or null when there is none or the branding could not be read.
 */
export function brandLogoOf(branding: PublicBranding | null): BrandLogo | null {
  const logo = branding?.public.logo;
  if (!branding || !logo) {
    return null;
  }
  const image = (source: PublicImage) => ({
    path: source.path,
    width: source.width,
    height: source.height,
  });
  return {
    light: image(logo.light),
    dark: logo.dark ? image(logo.dark) : null,
    mode: displayModeOf(branding),
  };
}

class SchemaError extends Error {}

const fail = (): never => {
  throw new SchemaError('The branding answer does not match the schema.');
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A path of this site (never an address of another host, never a script). */
const SAFE_PATH = /^\/(?!\/)[^\s\\]*$/;

const MAX_EDGE = 20_000;
const isEdge = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= MAX_EDGE;

function optionalText(value: unknown): string | null | undefined {
  if (value === undefined || value === null || typeof value === 'string') return value;
  return fail();
}

function parseImage(value: unknown): PublicImage {
  if (!isRecord(value)) {
    return fail();
  }
  const { path, width, height, alt } = value;
  if (typeof path !== 'string' || !SAFE_PATH.test(path) || !isEdge(width) || !isEdge(height)) {
    return fail();
  }
  const altText = alt === null || alt === undefined ? null : typeof alt === 'string' ? alt : fail();
  return { path, width, height, alt: altText };
}

function parseSite(value: unknown): PublicSiteBranding {
  if (!isRecord(value) || typeof value.theme !== 'string') {
    return fail();
  }
  const logo = value.logo;
  if (logo === null || logo === undefined) {
    return { theme: value.theme, logo: null };
  }
  if (!isRecord(logo)) {
    return fail();
  }
  const dark = logo.dark;
  return {
    theme: value.theme,
    logo: {
      light: parseImage(logo.light),
      dark: dark === null || dark === undefined ? null : parseImage(dark),
    },
  };
}

/**
 * Checks an answer of `GET /api/public/branding` against the schema of the contract (C11) and
 * gives it back, or null when it does not match: the caller then uses the defaults (D-R1). Only
 * the fields of the schema are copied, so an extra field never travels on.
 */
export function parsePublicBranding(value: unknown): PublicBranding | null {
  try {
    if (!isRecord(value)) {
      return fail();
    }
    const { siteName, copyrightText, logoDisplayMode, favicon } = value;
    if (typeof siteName !== 'string' || siteName.trim() === '') {
      return fail();
    }
    const copyright =
      copyrightText === null || copyrightText === undefined
        ? null
        : typeof copyrightText === 'string'
          ? copyrightText
          : fail();
    if (!(LOGO_DISPLAY_MODES as readonly unknown[]).includes(logoDisplayMode)) {
      return fail();
    }
    return {
      siteName,
      copyrightText: copyright,
      closingTitle: optionalText(value.closingTitle),
      closingText: optionalText(value.closingText),
      logoDisplayMode: logoDisplayMode as LogoDisplayMode,
      favicon: favicon === null || favicon === undefined ? null : parseImage(favicon),
      public: parseSite(value.public),
      admin: parseSite(value.admin),
    };
  } catch (error) {
    if (error instanceof SchemaError) {
      return null;
    }
    throw error;
  }
}
