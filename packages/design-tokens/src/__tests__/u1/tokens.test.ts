import { readFileSync } from 'node:fs';
import {
  breakpoints,
  colorPairs,
  colors,
  contrastRatio,
  renderTailwindCss,
  renderTokensCss,
  requiredRatio,
} from '../../index.ts';

const css = (name: string) =>
  readFileSync(new URL(`../../../css/${name}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('design tokens', () => {
  it.each(
    (['light', 'dark'] as const).flatMap((mode) =>
      colorPairs.map((pair) => ({ mode, ...pair, required: requiredRatio[pair.use] })),
    ),
  )('$mode: $foreground on $background reaches $required to 1', (pair) => {
    const ratio = contrastRatio(
      colors[pair.foreground][pair.mode],
      colors[pair.background][pair.mode],
    );

    expect(ratio).toBeGreaterThanOrEqual(pair.required);
  });

  it('gives every colour except the decorative border at least one checked pair', () => {
    const checked = new Set(colorPairs.flatMap((pair) => [pair.foreground, pair.background]));

    expect(Object.keys(colors).filter((name) => !checked.has(name as never))).toEqual(['border']);
  });

  it('uses the agreed breakpoints', () => {
    expect(breakpoints).toEqual({ xs: 0, sm: 480, md: 768, lg: 1024, xl: 1280 });
    expect(renderTailwindCss()).toContain('--breakpoint-sm: 30rem;');
    expect(renderTailwindCss()).toContain('--breakpoint-xl: 80rem;');
  });

  it('computes the known extreme ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBe(1);
  });

  it.each(['white', '#fff', '#12345g'])('refuses the unreadable colour %s', (value) => {
    expect(() => contrastRatio(value, '#000000')).toThrow(/Not a #rrggbb colour/);
  });

  it('keeps the committed CSS in step with the tokens', () => {
    expect(css('tokens.css')).toBe(renderTokensCss());
    expect(css('tailwind.css')).toBe(renderTailwindCss());
  });

  it('follows the operating system unless a theme class is set', () => {
    expect(renderTokensCss()).toMatch(/prefers-color-scheme: dark\) \{\n {2}:root:not\(\.light\)/);
    expect(renderTokensCss()).toContain(':root.dark {');
  });
});
