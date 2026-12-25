import type {
  BrandingSettings,
  BrandingSettingsRequest,
  LogoSet,
  MediaRef,
} from '@portfolio/api-client';
import { defaultThemeId, isThemeId, type ThemeId } from '@portfolio/design-tokens';

/** The limits of the settings (BR23.1, BR25.3); the server checks them again on every save (BR21.3). */
export const SITE_NAME_MAX = 120;
export const COPYRIGHT_MAX = 500;
export const FAVICON_MIN_EDGE = 256;
export const CLOSING_TITLE_MAX = 120;
export const CLOSING_TEXT_MAX = 300;

/** The copyright text when none is saved (BR21.5). */
export const DEFAULT_COPYRIGHT_TEMPLATE = '© {year} {name}';

export type LogoDisplayMode = 'besideName' | 'replacesName';
export type LogoSetName = 'sharedLogo' | 'publicLogo' | 'adminLogo';
export type LogoVariant = 'light' | 'dark';
export type GroupId = 'logo' | 'favicon' | 'theme' | 'text';

/** The four groups of the screen, in order (BR26.2). */
export const GROUPS: readonly GroupId[] = ['logo', 'favicon', 'theme', 'text'];
export const LOGO_SETS: readonly LogoSetName[] = ['sharedLogo', 'publicLogo', 'adminLogo'];

export interface LogoForm {
  light: MediaRef | null;
  dark: MediaRef | null;
}

/** What the owner is writing: every field of the record, the whole of it is sent on a save (BR21.3). */
export interface BrandingForm {
  siteName: string;
  copyrightText: string;
  logoDisplayMode: LogoDisplayMode;
  publicTheme: ThemeId;
  adminTheme: ThemeId;
  sharedLogo: LogoForm;
  publicLogo: LogoForm;
  adminLogo: LogoForm;
  favicon: MediaRef | null;
  /** The closing block of the home page, in each language (U15); empty means the default text. */
  closingTitle: { vi: string; en: string };
  closingText: { vi: string; en: string };
}

const emptyLogo = (): LogoForm => ({ light: null, dark: null });

const logoOf = (set: LogoSet): LogoForm => ({ light: set.light ?? null, dark: set.dark ?? null });

const themeOf = (value: string): ThemeId => (isThemeId(value) ? value : defaultThemeId);

export function formOf(settings: BrandingSettings): BrandingForm {
  return {
    siteName: settings.siteName ?? '',
    copyrightText: settings.copyrightText ?? '',
    logoDisplayMode: settings.logoDisplayMode === 'replacesName' ? 'replacesName' : 'besideName',
    publicTheme: themeOf(settings.publicTheme),
    adminTheme: themeOf(settings.adminTheme),
    sharedLogo: logoOf(settings.sharedLogo),
    publicLogo: logoOf(settings.publicLogo),
    adminLogo: logoOf(settings.adminLogo),
    favicon: settings.favicon ?? null,
    closingTitle: { vi: settings.closingTitle?.vi ?? '', en: settings.closingTitle?.en ?? '' },
    closingText: { vi: settings.closingText?.vi ?? '', en: settings.closingText?.en ?? '' },
  };
}

/** The text without spaces at both ends, or null when nothing is left (BR25.3). */
export function clean(text: string | null | undefined): string | null {
  const trimmed = text?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

const idOnly = (image: MediaRef | null) => (image ? { mediaId: image.mediaId } : null);
const setOf = (logo: LogoForm) => ({ light: idOnly(logo.light), dark: idOnly(logo.dark) });

/** The body of a save: ids of images only, texts without the spaces at both ends, empty texts as null. */
export function requestOf(form: BrandingForm): BrandingSettingsRequest {
  return {
    siteName: clean(form.siteName),
    copyrightText: clean(form.copyrightText),
    logoDisplayMode: form.logoDisplayMode,
    publicTheme: form.publicTheme,
    adminTheme: form.adminTheme,
    sharedLogo: setOf(form.sharedLogo),
    publicLogo: setOf(form.publicLogo),
    adminLogo: setOf(form.adminLogo),
    favicon: idOnly(form.favicon),
    // Both languages are always sent, so what the form shows is what is stored; two empty texts clear the closing block.
    closingTitle: { vi: clean(form.closingTitle.vi), en: clean(form.closingTitle.en) },
    closingText: { vi: clean(form.closingText.vi), en: clean(form.closingText.en) },
  };
}

/** True when the form differs from the stored record in anything that a save would send. */
export function isDirty(form: BrandingForm, base: BrandingForm): boolean {
  return JSON.stringify(requestOf(form)) !== JSON.stringify(requestOf(base));
}

/** One group back to its defaults (BR26.2): only in the form, nothing is saved until Save. */
export function resetGroup(form: BrandingForm, group: GroupId): BrandingForm {
  switch (group) {
    case 'logo':
      return {
        ...form,
        logoDisplayMode: 'besideName',
        sharedLogo: emptyLogo(),
        publicLogo: emptyLogo(),
        adminLogo: emptyLogo(),
      };
    case 'favicon':
      return { ...form, favicon: null };
    case 'theme':
      return { ...form, publicTheme: defaultThemeId, adminTheme: defaultThemeId };
    case 'text':
      return {
        ...form,
        siteName: '',
        copyrightText: '',
        closingTitle: { vi: '', en: '' },
        closingText: { vi: '', en: '' },
      };
  }
}

export function isSettings(value: unknown): value is BrandingSettings {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.version === 'number' &&
    typeof record.publicTheme === 'string' &&
    typeof record.sharedLogo === 'object' &&
    record.sharedLogo !== null
  );
}

/** The logo that shows on one site (BR22.1): its own set when it has a light image, else the shared set, else none. */
export function chooseLogo(form: BrandingForm, site: 'public' | 'admin'): LogoForm | null {
  const own = site === 'public' ? form.publicLogo : form.adminLogo;
  if (own.light) {
    return own;
  }
  return form.sharedLogo.light ? form.sharedLogo : null;
}

// ---- The texts (BR25) -----------------------------------------------------------------------------------------------

/** A placeholder is a `{`, text with no brace and a `}`; braces that make no pair are plain text (BR25.1). */
const PAIR = /\{[^{}]*\}/g;

/** The length in Unicode code points, the unit the server counts in (BR25.3). */
export const codePointLength = (text: string): number => [...text].length;

/** A control character, a line break included (BR25.4). */
export const hasControlCharacters = (text: string): boolean => /\p{Cc}/u.test(text);

/** The first pair of braces that is neither `{year}` nor `{name}`, or null (BR25.1). */
export function firstUnknownPlaceholder(text: string): string | null {
  for (const match of text.matchAll(PAIR)) {
    if (match[0] !== '{year}' && match[0] !== '{name}') {
      return match[0];
    }
  }
  return null;
}

/** The line the visitor sees (BR25.2): one pass, so a value that was put in is not scanned again. */
export function renderCopyright(
  template: string | null | undefined,
  year: number,
  siteName: string,
): string {
  const source = clean(template) ?? DEFAULT_COPYRIGHT_TEMPLATE;
  return source.replace(PAIR, (pair) =>
    pair === '{year}' ? String(year) : pair === '{name}' ? siteName : pair,
  );
}

// ---- The checks before a save (BR21.3: the server checks again) ------------------------------------------------------

/** One thing wrong with the form, in the shape of an error of the API (`field`, `code`, `detail`). */
export interface LocalIssue {
  field: string;
  code: string;
  detail?: string;
}

/** The code that refuses a favicon of this size, or null (BR23.1). */
export function faviconIssueOf(width: number, height: number): string | null {
  if (width !== height) {
    return 'favicon_not_square';
  }
  return width < FAVICON_MIN_EDGE ? 'favicon_too_small' : null;
}

function textIssues(field: string, text: string, max: number, placeholders: boolean): LocalIssue[] {
  const value = clean(text);
  if (value === null) {
    return [];
  }
  const issues: LocalIssue[] = [];
  if (codePointLength(value) > max) {
    issues.push({ field, code: 'too_long' });
  }
  const unknown = placeholders ? firstUnknownPlaceholder(value) : null;
  if (unknown !== null) {
    issues.push({ field, code: 'unknown_placeholder', detail: unknown });
  }
  if (hasControlCharacters(value)) {
    issues.push({ field, code: 'invalid_characters' });
  }
  return issues;
}

/** What the browser can see is wrong before it asks the server; the same codes as the server's (BR21.3). */
export function validateForm(form: BrandingForm): LocalIssue[] {
  const issues: LocalIssue[] = [
    ...textIssues('siteName', form.siteName, SITE_NAME_MAX, false),
    ...textIssues('copyrightText', form.copyrightText, COPYRIGHT_MAX, true),
  ];
  for (const set of LOGO_SETS) {
    if (form[set].dark && !form[set].light) {
      issues.push({ field: `${set}.dark`, code: 'logo_light_required' });
    }
  }
  const { favicon } = form;
  if (favicon && typeof favicon.width === 'number' && typeof favicon.height === 'number') {
    const code = faviconIssueOf(favicon.width, favicon.height);
    if (code) {
      issues.push({ field: 'favicon', code });
    }
  }
  return issues;
}

/** The order the fields have on the screen: the focus goes to the first one with an error (BR26.4). */
export const FIELD_ORDER: readonly string[] = [
  'sharedLogo.light',
  'sharedLogo.dark',
  'publicLogo.light',
  'publicLogo.dark',
  'adminLogo.light',
  'adminLogo.dark',
  'logoDisplayMode',
  'favicon',
  'publicTheme',
  'adminTheme',
  'siteName',
  'copyrightText',
  'closingTitle.vi',
  'closingTitle.en',
  'closingText.vi',
  'closingText.en',
];

/** The group a field belongs to, to mark the group that needs a fix. */
export function groupOfField(field: string): GroupId | null {
  if (field.endsWith('Logo') || field.includes('Logo.') || field === 'logoDisplayMode') {
    return 'logo';
  }
  if (field === 'favicon') {
    return 'favicon';
  }
  if (field === 'publicTheme' || field === 'adminTheme') {
    return 'theme';
  }
  return field === 'siteName' ||
    field === 'copyrightText' ||
    field.startsWith('closingTitle') ||
    field.startsWith('closingText')
    ? 'text'
    : null;
}

/** The id of the element that takes the focus for a field, so an error can send the focus there. */
export function fieldElementId(field: string): string {
  return `branding-field-${field.replace('.', '-')}`;
}
