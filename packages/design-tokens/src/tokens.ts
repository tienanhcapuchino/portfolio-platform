/**
 * Source of truth of the design tokens shared by web and admin. The CSS files in ../css are
 * generated from this module (`pnpm run build:css`) and a test keeps them in step.
 *
 * Neutrals and fonts come from the template; blue is the accent and the focus ring.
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
  background: { light: '#ffffff', dark: '#121212' },
  foreground: { light: '#0a0a0a', dark: '#fafafa' },
  card: { light: '#ffffff', dark: '#171717' },
  cardForeground: { light: '#0a0a0a', dark: '#fafafa' },
  primary: { light: '#171717', dark: '#e5e5e5' },
  primaryForeground: { light: '#fafafa', dark: '#171717' },
  secondary: { light: '#f5f5f5', dark: '#262626' },
  secondaryForeground: { light: '#171717', dark: '#fafafa' },
  muted: { light: '#f5f5f5', dark: '#262626' },
  mutedForeground: { light: '#5f5f5f', dark: '#a1a1a1' },
  accent: { light: '#1d4ed8', dark: '#60a5fa' },
  accentForeground: { light: '#ffffff', dark: '#0a0a0a' },
  success: { light: '#146c34', dark: '#4ade80' },
  danger: { light: '#b91c1c', dark: '#f87171' },
  /** Decorative separators. */
  border: { light: '#e5e5e5', dark: '#2b2b2b' },
  /** Boundary of form controls. */
  input: { light: '#737373', dark: '#8a8a8a' },
  focusRing: { light: '#2563eb', dark: '#60a5fa' },
} as const satisfies Record<string, ThemeColor>;

export type ColorName = keyof typeof colors;

export const typography = {
  fontSans: 'var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui, sans-serif',
  fontMono: 'var(--font-geist-mono, "Geist Mono"), ui-monospace, monospace',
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
  md: '0.625rem',
  lg: '1rem',
} as const;

export const shadow = {
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.08)',
  md: '0 4px 12px -2px rgb(0 0 0 / 0.12)',
} as const;
