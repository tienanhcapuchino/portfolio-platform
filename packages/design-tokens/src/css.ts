import {
  breakpoints,
  colors,
  radius,
  shadow,
  spacing,
  themes,
  typography,
  type ThemePalette,
} from './tokens.ts';

const header = '/* Generated from src/tokens.ts by `pnpm run build:css`. Do not edit. */\n';

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const declarations = (entries: readonly (readonly [string, string])[], indent: string) =>
  entries.map(([name, value]) => `${indent}--${name}: ${value};`).join('\n');

const themeColors = (mode: 'light' | 'dark', palette: ThemePalette = colors) =>
  Object.entries(palette).map(([name, value]) => [`pf-${kebab(name)}`, value[mode]] as const);

/**
 * The palettes of the extra themes, selected by `data-theme` on the root element. Every selector is
 * more specific than the base blocks, so a theme wins in light mode, under the operating system's
 * dark preference and under the class "dark"; the class "light" still pins light mode. The theme
 * `workshop` has no block: its palette is the base one.
 */
const themeBlocks = () =>
  Object.entries(themes)
    .map(
      ([id, palette]) => `
:root[data-theme='${id}'] {
  color-scheme: light;
${declarations(themeColors('light', palette), '  ')}
}

@media (prefers-color-scheme: dark) {
  :root[data-theme='${id}']:not(.light) {
    color-scheme: dark;
${declarations(themeColors('dark', palette), '    ')}
  }
}

:root.dark[data-theme='${id}'] {
  color-scheme: dark;
${declarations(themeColors('dark', palette), '  ')}
}
`,
    )
    .join('');

const scale = (prefix: string, values: Record<string, string>) =>
  Object.entries(values).map(([name, value]) => [`${prefix}-${name}`, value] as const);

/**
 * Custom properties for both themes. The operating system preference decides unless the document
 * carries the class "light" or "dark".
 */
export function renderTokensCss(): string {
  const shared = [
    ...scale('pf-space', spacing),
    ...scale('pf-radius', radius),
    ...scale('pf-shadow', shadow),
    ['pf-font-sans', typography.fontSans] as const,
    ['pf-font-mono', typography.fontMono] as const,
    ['pf-font-display', typography.fontDisplay] as const,
  ];
  return `${header}
:root {
  color-scheme: light;
${declarations([...themeColors('light'), ...shared], '  ')}
}

@media (prefers-color-scheme: dark) {
  :root:not(.light) {
    color-scheme: dark;
${declarations(themeColors('dark'), '    ')}
  }
}

:root.dark {
  color-scheme: dark;
${declarations(themeColors('dark'), '  ')}
}
${themeBlocks()}`;
}

/** Tailwind CSS v4 theme that exposes the tokens as utilities. */
export function renderTailwindCss(): string {
  const entries = [
    ...Object.keys(colors).map(
      (name) => [`color-${kebab(name)}`, `var(--pf-${kebab(name)})`] as const,
    ),
    ['color-ring', 'var(--pf-focus-ring)'] as const,
    ['font-sans', 'var(--pf-font-sans)'] as const,
    ['font-mono', 'var(--pf-font-mono)'] as const,
    ['font-display', 'var(--pf-font-display)'] as const,
    ...Object.keys(radius).map((name) => [`radius-${name}`, `var(--pf-radius-${name})`] as const),
    ...Object.keys(shadow).map((name) => [`shadow-${name}`, `var(--pf-shadow-${name})`] as const),
  ];
  const screens = Object.entries(breakpoints)
    .filter(([, width]) => width > 0)
    .map(([name, width]) => [`breakpoint-${name}`, `${width / 16}rem`] as const);

  return `${header}
@theme {
${declarations(screens, '  ')}
}

@theme inline {
${declarations(entries, '  ')}
}
`;
}
