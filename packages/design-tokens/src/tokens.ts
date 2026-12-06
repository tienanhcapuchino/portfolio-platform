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
