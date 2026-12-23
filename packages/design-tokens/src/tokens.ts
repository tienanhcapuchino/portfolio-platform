/**
 * Source of truth of the design tokens shared by web and admin. The CSS files in ../css are
 * generated from this module (`pnpm run build:css`) and a test keeps them in step.
 *
 * Palette and type follow the "tool wall" design of the public site v2 (U15, ADR-0044): a neutral
 * workshop surface, one signal colour per theme, a dark board colour for the tool wall and the
 * simulations, Barlow for text, Barlow Semi Condensed for headings and IBM Plex Mono for figures.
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

/** The colours of a theme under the names of the prototype (handoff v2, appendix A). */
interface Swatch {
  readonly paper: ThemeColor;
  readonly paper2: ThemeColor;
  readonly panel: ThemeColor;
  readonly ink: ThemeColor;
  readonly text: ThemeColor;
  readonly muted: ThemeColor;
  readonly rule: ThemeColor;
  readonly frame: ThemeColor;
  readonly steel: ThemeColor;
  readonly steel2: ThemeColor;
  readonly signal: ThemeColor;
  readonly on: ThemeColor;
  readonly hi: ThemeColor;
  readonly acc: ThemeColor;
  readonly soft: ThemeColor;
  readonly onBoard: ThemeColor;
  /** The board of the tool wall in light mode; dark mode is this colour mixed with 14% black. */
  readonly board: string;
}

const pair = (light: string, dark: string): ThemeColor => ({ light, dark });

/** Mixes a "#rrggbb" colour with black; `share` is the part of black, 0 to 1. */
function darken(hex: string, share: number): string {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `#${channels
    .map((value) =>
      Math.round(value * (1 - share))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

const SUCCESS = pair('#146c34', '#5db872');
const DANGER = pair('#b91c1c', '#ee7676');

/** Maps the colours of the prototype to the token names of the packages. */
function paletteOf(s: Swatch) {
  return {
    background: s.paper,
    foreground: s.text,
    card: s.panel,
    cardForeground: s.ink,
    /** The signal colour: a fill (button, active tool), never a text colour on a light surface. */
    primary: s.signal,
    primaryForeground: s.on,
    /** Hover of the primary button: ink in light mode (text is the page colour), a lighter signal in dark mode. */
    primaryHover: pair(s.ink.light, s.hi.dark),
    primaryHoverForeground: pair(s.paper.light, s.on.dark),
    secondary: s.steel,
    secondaryForeground: s.ink,
    muted: s.paper2,
    mutedForeground: s.muted,
    /** Links and accent text: the deep variant of the signal colour. */
    accent: s.acc,
    accentForeground: pair('#ffffff', s.on.dark),
    /** The light wash of the accent: the "current" label and the active table of contents entry. */
    accentSoft: s.soft,
    /** The signal colour on the dark board: the lent tool and the screen text of a simulation. */
    onBoard: s.onBoard,
    /** The dark board of the tool wall, the recorder and the screens. */
    board: pair(s.board, darken(s.board, 0.14)),
    success: SUCCESS,
    danger: DANGER,
    /** Decorative separators. */
    border: s.rule,
    /** Boundary of form controls. */
    input: s.frame,
    focusRing: s.acc,
  } as const satisfies Record<string, ThemeColor>;
}

const workshop: Swatch = {
  paper: pair('#ecedea', '#1b1e21'),
  paper2: pair('#e2e4e0', '#212529'),
  panel: pair('#f8f8f6', '#24282c'),
  ink: pair('#1d2226', '#eceef0'),
  text: pair('#24292e', '#d9dde0'),
  muted: pair('#575d63', '#a5abb1'),
  rule: pair('#d1d4cf', '#33393e'),
  frame: pair('#80868b', '#7f868d'),
  steel: pair('#dfe1dd', '#2a2f34'),
  steel2: pair('#c9ccc7', '#363c42'),
  signal: pair('#ff6a13', '#ff7a2e'),
  on: pair('#15171a', '#1b1e21'),
  hi: pair('#ff9a55', '#ffb27f'),
  acc: pair('#a8420a', '#ffa266'),
  soft: pair('#ffe1cf', '#3e2716'),
  onBoard: pair('#ff6a13', '#ff7a2e'),
  board: '#1e2a33',
};

const safety: Swatch = {
  paper: pair('#eeede8', '#1c1b18'),
  paper2: pair('#e4e2db', '#22211d'),
  panel: pair('#f9f8f4', '#26251f'),
  ink: pair('#1f1e1a', '#efeee8'),
  text: pair('#2a2924', '#dcdad2'),
  muted: pair('#5c5a52', '#a9a69c'),
  rule: pair('#d5d3ca', '#36352e'),
  frame: pair('#85837a', '#827f75'),
  steel: pair('#e2e0d8', '#2c2b25'),
  steel2: pair('#cdcbc2', '#38362f'),
  signal: pair('#f2b300', '#ffc21a'),
  on: pair('#1f1e1a', '#1c1b18'),
  hi: pair('#ffd04d', '#ffd866'),
  acc: pair('#7a5600', '#ffcf4d'),
  soft: pair('#fdf0c4', '#3a3115'),
  onBoard: pair('#f2b300', '#ffc21a'),
  board: '#26251f',
};

const blueprint: Swatch = {
  paper: pair('#edf0f5', '#161a22'),
  paper2: pair('#e2e7ef', '#1b2029'),
  panel: pair('#f9fafc', '#1f2530'),
  ink: pair('#141b2b', '#e9edf5'),
  text: pair('#1d2536', '#d5dbe6'),
  muted: pair('#545e72', '#a0a9b8'),
  rule: pair('#d3d9e3', '#2e3542'),
  frame: pair('#7b869a', '#7a8496'),
  steel: pair('#dfe4ec', '#262d39'),
  steel2: pair('#c8d0dc', '#313946'),
  signal: pair('#2f5bea', '#7391ff'),
  on: pair('#ffffff', '#0f1420'),
  hi: pair('#8aa4ff', '#a8bbff'),
  acc: pair('#2347c8', '#9cb1ff'),
  soft: pair('#dde5ff', '#1f2a4a'),
  onBoard: pair('#8aa4ff', '#7391ff'),
  board: '#17223a',
};

const verdigris: Swatch = {
  paper: pair('#ebefee', '#151c1b'),
  paper2: pair('#e0e6e5', '#1a2221'),
  panel: pair('#f7f9f9', '#1e2726'),
  ink: pair('#142422', '#e6efed'),
  text: pair('#1c2e2c', '#d2dcda'),
  muted: pair('#52625f', '#9db0ac'),
  rule: pair('#d0dad8', '#2c3836'),
  frame: pair('#7b8a87', '#788986'),
  steel: pair('#dce4e2', '#243030'),
  steel2: pair('#c5d1ce', '#2f3c3a'),
  signal: pair('#0b7d72', '#3cc7b4'),
  on: pair('#ffffff', '#0f1716'),
  hi: pair('#4fd1c0', '#86e3d6'),
  acc: pair('#0a6b62', '#6fd8c9'),
  soft: pair('#d3efea', '#173430'),
  onBoard: pair('#4fd1c0', '#3cc7b4'),
  board: '#172a2a',
};

const arc: Swatch = {
  paper: pair('#eeedf3', '#18161f'),
  paper2: pair('#e4e2ec', '#1e1b27'),
  panel: pair('#faf9fc', '#23202d'),
  ink: pair('#1c1830', '#eeecf5'),
  text: pair('#252139', '#dcd9e6'),
  muted: pair('#5b5670', '#aaa5bb'),
  rule: pair('#d7d4e0', '#343041'),
  frame: pair('#84809a', '#827d96'),
  steel: pair('#e2dfea', '#2a2735'),
  steel2: pair('#ccc8d8', '#363244'),
  signal: pair('#6b46e5', '#9d82ff'),
  on: pair('#ffffff', '#15121f'),
  hi: pair('#ab95ff', '#c4b5ff'),
  acc: pair('#5634c9', '#b3a0ff'),
  soft: pair('#e6defe', '#2d2550'),
  onBoard: pair('#ab95ff', '#9d82ff'),
  board: '#211d35',
};

export type ColorName = keyof ReturnType<typeof paletteOf>;
export type ThemePalette = Readonly<Record<ColorName, ThemeColor>>;

/** The five themes the site owner can pick (U15, ADR-0044, replaces U11's list). Keep in step with the API enum. */
export const themeIds = ['workshop', 'safety', 'blueprint', 'verdigris', 'arc'] as const;
export type ThemeId = (typeof themeIds)[number];

/** The theme every setting falls back to; its palette is `colors`, so its CSS is the base block. */
export const defaultThemeId: ThemeId = 'workshop';

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (themeIds as readonly string[]).includes(value);
}

/** The base palette (theme `workshop`): `:root` carries it, so the default theme needs no attribute. */
export const colors = paletteOf(workshop);

/** The four palettes besides `workshop`. Each is a full palette for both modes. A test measures every pair (BR24.3). */
export const themes = {
  safety: paletteOf(safety),
  blueprint: paletteOf(blueprint),
  verdigris: paletteOf(verdigris),
  arc: paletteOf(arc),
} as const satisfies Record<Exclude<ThemeId, 'workshop'>, ThemePalette>;

/** Every theme by id, `workshop` being the base `colors` table. */
export const themePalettes: Readonly<Record<ThemeId, ThemePalette>> = {
  workshop: colors,
  ...themes,
};

export const typography = {
  /** Body text. The variables are set by `next/font` in the web app. */
  fontSans: 'var(--font-barlow, "Barlow"), ui-sans-serif, system-ui, sans-serif',
  /** Dates, figures, logs and diagram labels only. */
  fontMono: 'var(--font-plex-mono, "IBM Plex Mono"), ui-monospace, monospace',
  /** Every heading. */
  fontDisplay:
    'var(--font-barlow-semi-condensed, "Barlow Semi Condensed"), var(--font-barlow, "Barlow"), ui-sans-serif, system-ui, sans-serif',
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
