// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const theme = read('../../app/web-theme.css');
const globals = read('../../app/globals.css');

/** The declarations of the block that starts with `header`, as a map of `--name` to value. */
function variablesOf(css: string, header: string): Record<string, string> {
  const start = css.indexOf(header);
  if (start < 0) {
    throw new Error(`block not found: ${header}`);
  }
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  const body = css.slice(open + 1, close);
  const result: Record<string, string> = {};
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    result[match[1]] = match[2].trim();
  }
  return result;
}

const light = variablesOf(theme, ':root {');
const systemDark = variablesOf(theme, ':root:not(.light) {');
const chosenDark = variablesOf(theme, ':root.dark {');

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) {
    throw new Error(`not a six digit colour: ${hex}`);
  }
  const n = parseInt(match[1], 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

/** WCAG 2.x contrast ratio of two colours. */
function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT = 4.5;
const COMPONENT = 3;

// [foreground, background, minimum]
const pairs: readonly (readonly [string, string, number])[] = [
  ['--pf-foreground', '--pf-background', TEXT],
  ['--pf-card-foreground', '--pf-card', TEXT],
  ['--pf-muted-foreground', '--pf-background', TEXT],
  ['--pf-muted-foreground', '--pf-muted', TEXT],
  ['--pf-muted-foreground', '--pf-card', TEXT],
  ['--pf-primary-foreground', '--pf-primary', TEXT],
  ['--pf-accent-foreground', '--pf-accent', TEXT],
  ['--pf-primary', '--pf-background', TEXT],
  ['--pf-primary', '--pf-card', TEXT],
  ['--pf-accent', '--pf-background', TEXT],
  ['--pf-foreground', '--pf-primary-soft', TEXT],
  ['--pf-primary', '--pf-primary-soft', TEXT],
  ['--pf-primary', '--pf-muted', TEXT],
  ['--pf-muted-foreground', '--pf-primary-soft', TEXT],
  ['--pf-focus-ring', '--pf-background', COMPONENT],
  ['--pf-focus-ring', '--pf-card', COMPONENT],
  ['--pf-input', '--pf-background', COMPONENT],
  ['--pf-input', '--pf-card', COMPONENT],
];

const modes: readonly (readonly [string, Record<string, string>])[] = [
  ['light', light],
  ['dark chosen with the toggle', chosenDark],
  ['dark from the system', systemDark],
];

describe('theme contrast (FR7.1)', () => {
  describe.each(modes)('%s', (_name, values) => {
    it.each(pairs)('%s on %s is at least %s:1', (foreground, background, minimum) => {
      const fg = values[foreground] ?? light[foreground];
      const bg = values[background] ?? light[background];
      expect(ratio(fg, bg), `${foreground} ${fg} on ${background} ${bg}`).toBeGreaterThanOrEqual(
        minimum,
      );
    });
  });

  it('computes the ratio like the WCAG definition', () => {
    expect(ratio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(ratio('#777777', '#777777')).toBeCloseTo(1, 5);
  });

  it('rejects a colour that is not six hex digits', () => {
    expect(() => luminance('#fff')).toThrow('six digit');
  });
});

describe('theme values (FR7.1, FR7.2)', () => {
  it('is neutral with one blue accent, in light and in dark', () => {
    expect(light['--pf-primary']).toBe('#1d4ed8');
    expect(chosenDark['--pf-primary']).toBe('#60a5fa');
    expect(light['--pf-background']).toBe('#fafafa');
    expect(chosenDark['--pf-background']).toBe('#0a0a0a');
  });

  it('gives the system dark block the same values as the chosen dark block', () => {
    expect(systemDark).toEqual(
      Object.fromEntries(Object.entries(chosenDark).filter(([name]) => name in systemDark)),
    );
    // Every colour that dark changes is repeated in both dark places.
    for (const name of Object.keys(chosenDark)) {
      expect(systemDark[name], name).toBe(chosenDark[name]);
    }
  });

  it('adds the soft accent, the pill radius and the dock height', () => {
    expect(light['--pf-primary-soft']).toBe('#eff6ff');
    expect(chosenDark['--pf-primary-soft']).toBe('#172554');
    expect(light['--pf-radius-pill']).toBe('9999px');
    expect(light['--dock-height']).toBe('4.5rem');
  });

  it('is loaded after the token package and touches no other package or app', () => {
    const tokens = globals.indexOf("@import '@portfolio/design-tokens/tokens.css'");
    const web = globals.indexOf("@import './web-theme.css'");
    expect(tokens).toBeGreaterThanOrEqual(0);
    expect(web).toBeGreaterThan(tokens);
    expect(theme).not.toMatch(/design-tokens|apps\/admin|@import/);
  });
});
