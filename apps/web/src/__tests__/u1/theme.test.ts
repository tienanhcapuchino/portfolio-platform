// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const themeSource = read('../../app/web-theme.css');
// The rules only: the header comment may name the packages and the attribute it no longer uses.
const theme = themeSource.replace(/\/\*[\s\S]*?\*\//g, '');
const globals = read('../../app/globals.css');

/**
 * The colours of the public site come from the design token package (U15, ADR-0044); their contrast is measured there,
 * for the five themes in light and in dark (`packages/design-tokens/src/__tests__`). This file only keeps the web layer honest.
 */
describe('web theme layer (U15)', () => {
  it('no longer redraws any colour', () => {
    expect(theme).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(theme).not.toMatch(
      /--pf-(background|foreground|card|primary|accent|border|input|focus-ring|muted|secondary)\s*:/,
    );
    expect(theme).not.toContain('data-theme');
  });

  it('keeps the soft accent as an alias of the token, and the pill radius', () => {
    expect(theme).toContain('--pf-primary-soft: var(--pf-accent-soft);');
    expect(theme).toContain('--pf-radius-pill: 9999px;');
    expect(theme).not.toContain('--dock-height');
  });

  it('is loaded after the token package and touches no other package or app', () => {
    const tokens = globals.indexOf("@import '@portfolio/design-tokens/tokens.css'");
    const web = globals.indexOf("@import './web-theme.css'");
    expect(tokens).toBeGreaterThanOrEqual(0);
    expect(web).toBeGreaterThan(tokens);
    expect(theme).not.toMatch(/design-tokens|apps\/admin|@import/);
  });
});
