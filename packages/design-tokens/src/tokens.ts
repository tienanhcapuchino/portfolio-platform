/**
 * Source of truth of the design tokens shared by web and admin. The CSS files in ../css are
 * generated from this module (`pnpm run build:css`) and a test keeps them in step.
 *
 * Palette and type follow the Claude design system from getdesign.md: a warm cream canvas, coral
 * as the one brand colour, a warm dark surface for dark mode and a serif for display headlines.
 */
export const breakpoints = {
  xs: 0,
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1280,
} as const;

export interface ThemeColor {
  readonly light: string;
  readonly dark: string;
}

export const colors = {
  background: { light: '#faf9f5', dark: '#181715' },
  foreground: { light: '#141413', dark: '#faf9f5' },
  card: { light: '#f5f0e8', dark: '#252320' },
  cardForeground: { light: '#141413', dark: '#faf9f5' },
  /** Coral CTA. A little deeper than the brand coral (#cc785c) so white text reaches 4.5 to 1. */
  primary: { light: '#b3573a', dark: '#cc785c' },
  primaryForeground: { light: '#ffffff', dark: '#181715' },
  secondary: { light: '#e8e0d2', dark: '#2f2d29' },
  secondaryForeground: { light: '#141413', dark: '#faf9f5' },
  muted: { light: '#efe9de', dark: '#2a2825' },
  mutedForeground: { light: '#65635d', dark: '#a09d96' },
  /** Inline links: the coral, darkened to read as text on every cream surface. */
  accent: { light: '#9c4f36', dark: '#e08a6c' },
  accentForeground: { light: '#ffffff', dark: '#181715' },
  success: { light: '#146c34', dark: '#5db872' },
  danger: { light: '#b91c1c', dark: '#ee7676' },
  /** Decorative separators. */
  border: { light: '#e6dfd8', dark: '#3a3834' },
  /** Boundary of form controls. */
  input: { light: '#85827a', dark: '#8a8780' },
  focusRing: { light: '#a9583e', dark: '#e08a6c' },
} as const satisfies Record<string, ThemeColor>;

export type ColorName = keyof typeof colors;

/** The five themes the site owner can pick (U11, BR24.1). Keep in step with the API enum. */
export const themeIds = ['claude', 'ocean', 'forest', 'violet', 'slate'] as const;
export type ThemeId = (typeof themeIds)[number];

export type ThemePalette = Readonly<Record<ColorName, ThemeColor>>;

/** The theme every setting falls back to; its palette is `colors`, so its CSS never changes. */
export const defaultThemeId: ThemeId = 'claude';

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (themeIds as readonly string[]).includes(value);
}

/**
 * The four palettes besides `claude` (which is `colors`). Each is a full palette for both modes.
 * Neutral text, borders of controls and the success and danger colours are shared on purpose;
 * a theme changes surfaces, brand and focus colours. A test measures every pair (BR24.3).
 */
export const themes = {
  ocean: {
    background: { light: '#f4f9fc', dark: '#0f1a22' },
    foreground: { light: '#14171a', dark: '#f3f5f7' },
    card: { light: '#e9f1f7', dark: '#16232d' },
    cardForeground: { light: '#14171a', dark: '#f3f5f7' },
    primary: { light: '#0b6e99', dark: '#3aa0d0' },
    primaryForeground: { light: '#ffffff', dark: '#0e1114' },
    secondary: { light: '#d3e3ef', dark: '#223644' },
    secondaryForeground: { light: '#14171a', dark: '#f3f5f7' },
    muted: { light: '#e0ebf3', dark: '#1c2c38' },
    mutedForeground: { light: '#565a60', dark: '#a3a9b0' },
    accent: { light: '#0b628a', dark: '#6cc0e8' },
    accentForeground: { light: '#ffffff', dark: '#0e1114' },
    success: { light: '#146c34', dark: '#5db872' },
    danger: { light: '#b91c1c', dark: '#ee7676' },
    border: { light: '#d0dde8', dark: '#2a3d4b' },
    input: { light: '#6f757c', dark: '#8b929a' },
    focusRing: { light: '#0b6e99', dark: '#6cc0e8' },
  },
  forest: {
    background: { light: '#f5faf5', dark: '#0f1a14' },
    foreground: { light: '#14171a', dark: '#f3f5f7' },
    card: { light: '#e8f2e8', dark: '#16241b' },
    cardForeground: { light: '#14171a', dark: '#f3f5f7' },
    primary: { light: '#2d6a4f', dark: '#4fae70' },
    primaryForeground: { light: '#ffffff', dark: '#0e1114' },
    secondary: { light: '#cfe3d1', dark: '#25382b' },
    secondaryForeground: { light: '#14171a', dark: '#f3f5f7' },
    muted: { light: '#dfece0', dark: '#1d2f23' },
    mutedForeground: { light: '#565a60', dark: '#a3a9b0' },
    accent: { light: '#1e5a3e', dark: '#86d19f' },
    accentForeground: { light: '#ffffff', dark: '#0e1114' },
    success: { light: '#146c34', dark: '#5db872' },
    danger: { light: '#b91c1c', dark: '#ee7676' },
    border: { light: '#cfe0d1', dark: '#2c4234' },
    input: { light: '#6f757c', dark: '#8b929a' },
    focusRing: { light: '#2d6a4f', dark: '#86d19f' },
  },
  violet: {
    background: { light: '#f9f6fd', dark: '#171222' },
    foreground: { light: '#14171a', dark: '#f3f5f7' },
    card: { light: '#efe9f8', dark: '#1f1930' },
    cardForeground: { light: '#14171a', dark: '#f3f5f7' },
    primary: { light: '#6a3fb5', dark: '#a78bfa' },
    primaryForeground: { light: '#ffffff', dark: '#0e1114' },
    secondary: { light: '#ddd2f0', dark: '#2f2647' },
    secondaryForeground: { light: '#14171a', dark: '#f3f5f7' },
    muted: { light: '#ece6f7', dark: '#271f3b' },
    mutedForeground: { light: '#565a60', dark: '#a3a9b0' },
    accent: { light: '#5b2f9e', dark: '#c4b0fc' },
    accentForeground: { light: '#ffffff', dark: '#0e1114' },
    success: { light: '#146c34', dark: '#5db872' },
    danger: { light: '#b91c1c', dark: '#ee7676' },
    border: { light: '#ddd3ee', dark: '#3a2f55' },
    input: { light: '#6f757c', dark: '#8b929a' },
    focusRing: { light: '#6a3fb5', dark: '#c4b0fc' },
  },
  slate: {
    background: { light: '#f6f7f9', dark: '#111418' },
    foreground: { light: '#14171a', dark: '#f3f5f7' },
    card: { light: '#eceff3', dark: '#1a1f25' },
    cardForeground: { light: '#14171a', dark: '#f3f5f7' },
    primary: { light: '#2f4a66', dark: '#8fb3d9' },
    primaryForeground: { light: '#ffffff', dark: '#0e1114' },
    secondary: { light: '#d4dbe4', dark: '#2b343e' },
    secondaryForeground: { light: '#14171a', dark: '#f3f5f7' },
    muted: { light: '#e2e7ed', dark: '#232a32' },
    mutedForeground: { light: '#565a60', dark: '#a3a9b0' },
    accent: { light: '#2c5282', dark: '#b8cde6' },
    accentForeground: { light: '#ffffff', dark: '#0e1114' },
    success: { light: '#146c34', dark: '#5db872' },
    danger: { light: '#b91c1c', dark: '#ee7676' },
    border: { light: '#d5dbe3', dark: '#313b46' },
    input: { light: '#6f757c', dark: '#8b929a' },
    focusRing: { light: '#2f4a66', dark: '#b8cde6' },
  },
} as const satisfies Record<Exclude<ThemeId, 'claude'>, ThemePalette>;

/** Every theme by id, `claude` being the original `colors` table. */
export const themePalettes: Readonly<Record<ThemeId, ThemePalette>> = { claude: colors, ...themes };

export const typography = {
  fontSans: 'var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui, sans-serif',
  fontMono: 'var(--font-geist-mono, "Geist Mono"), ui-monospace, monospace',
  /** Display headlines; Tiempos Headline or Cormorant Garamond are used when installed. */
  fontSerif:
    '"Tiempos Headline", "Cormorant Garamond", "EB Garamond", Georgia, "Times New Roman", serif',
} as const;

export const spacing = {
  xs: '0.25rem',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2.5rem',
} as const;

export const radius = {
  sm: '0.375rem',
  md: '0.5rem',
  lg: '0.75rem',
  xl: '1rem',
} as const;

export const shadow = {
  sm: '0 1px 3px 0 rgb(20 20 19 / 0.08)',
  md: '0 4px 12px -2px rgb(20 20 19 / 0.12)',
} as const;
