import { readFileSync } from 'node:fs';
import {
  colorPairs,
  colors,
  contrastRatio,
  defaultThemeId,
  isThemeId,
  renderTailwindCss,
  renderTokensCss,
  requiredRatio,
  themeIds,
  themePalettes,
  themes,
  type ColorName,
  type ThemeId,
} from '../../index.ts';

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const modes = ['light', 'dark'] as const;
const colorNames = Object.keys(colors) as ColorName[];

describe('themes (U11, BR24)', () => {
  it('lists the five themes with claude first', () => {
    expect(themeIds).toEqual(['claude', 'ocean', 'forest', 'violet', 'slate']);
    expect(defaultThemeId).toBe('claude');
    expect(Object.keys(themes)).toEqual(['ocean', 'forest', 'violet', 'slate']);
  });

  it('uses the original colours as the claude theme', () => {
    expect(themePalettes.claude).toBe(colors);
  });

  it.each([
    ['claude', true],
    ['slate', true],
    ['Claude', false],
    ['red', false],
    ['', false],
    [null, false],
    [3, false],
  ])('knows the theme id %s: %s', (value, expected) => {
    expect(isThemeId(value)).toBe(expected);
  });

  it.each(themeIds)('gives %s a full palette of valid colours for both modes', (id) => {
    const palette = themePalettes[id];

    expect(Object.keys(palette).sort()).toEqual([...colorNames].sort());
    for (const name of colorNames) {
      for (const mode of modes) {
        expect(palette[name][mode]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it.each(
    themeIds.flatMap((id) =>
      modes.flatMap((mode) =>
        colorPairs.map((pair) => ({ id, mode, ...pair, required: requiredRatio[pair.use] })),
      ),
    ),
  )('$id $mode: $foreground on $background reaches $required to 1', (pair) => {
    const palette = themePalettes[pair.id];

    const ratio = contrastRatio(
      palette[pair.foreground][pair.mode],
      palette[pair.background][pair.mode],
    );

    expect(ratio).toBeGreaterThanOrEqual(pair.required);
  });

  it('gives every theme the same set of checked pairs (every colour but the border)', () => {
    const checked = new Set<ColorName>(colorPairs.flatMap((p) => [p.foreground, p.background]));

    expect(colorNames.filter((name) => !checked.has(name))).toEqual(['border']);
  });

  it('makes the palettes differ from each other in the brand colour', () => {
    const primaries = themeIds.flatMap((id) =>
      modes.map((mode) => themePalettes[id].primary[mode]),
    );

    expect(new Set(primaries).size).toBe(primaries.length);
  });
});

describe('generated CSS of the themes', () => {
  const generated = renderTokensCss();

  it('keeps the committed files in step with the tokens', () => {
    expect(read('../../../css/tokens.css')).toBe(generated);
    expect(read('../../../css/tailwind.css')).toBe(renderTailwindCss());
  });

  it.each(Object.keys(themes))('writes the three blocks of %s', (id) => {
    expect(generated).toContain(`:root[data-theme='${id}'] {`);
    expect(generated).toContain(`:root[data-theme='${id}']:not(.light) {`);
    expect(generated).toContain(`:root.dark[data-theme='${id}'] {`);
  });

  it('writes no block for the claude theme, so its CSS is the one before U11', () => {
    expect(generated).not.toContain("data-theme='claude'");
    const base = generated.slice(0, generated.indexOf(":root[data-theme='ocean']"));

    expect(base.trimEnd().endsWith('}')).toBe(true);
    expect(base).toContain('--pf-background: #faf9f5;');
    expect(base).toContain('--pf-background: #181715;');
    expect(base).not.toContain('data-theme');
  });

  it('puts the colours of the theme in each block', () => {
    for (const [id, palette] of Object.entries(themes)) {
      const start = generated.indexOf(`:root[data-theme='${id}'] {`);
      const light = generated.slice(start, generated.indexOf('}', start));
      const darkStart = generated.indexOf(`:root.dark[data-theme='${id}'] {`);
      const dark = generated.slice(darkStart, generated.indexOf('}', darkStart));

      expect(light).toContain(`--pf-primary: ${palette.primary.light};`);
      expect(dark).toContain(`--pf-primary: ${palette.primary.dark};`);
    }
  });

  it('lets the class "light" pin light mode and the operating system choose otherwise', () => {
    expect(generated).toMatch(
      /@media \(prefers-color-scheme: dark\) \{\n {2}:root\[data-theme='ocean'\]:not\(\.light\) \{/,
    );
  });
});

describe('theme ids against the API', () => {
  it('match the ThemeIds of the backend', () => {
    const source = read('../../../../../src/Portfolio.Domain/Branding/BrandingConstants.cs');
    const block = /static class ThemeIds\s*\{([\s\S]*?)\n\}/.exec(source)?.[1] ?? '';
    const backend = [...block.matchAll(/public const string \w+ = "([a-z]+)";/g)].map(
      (match) => match[1] as ThemeId,
    );

    expect(backend.length).toBeGreaterThan(0);
    expect([...backend].sort()).toEqual([...themeIds].sort());
  });
});
