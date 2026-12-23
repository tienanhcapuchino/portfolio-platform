// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contentSecurityPolicy } from '@/lib/security-headers';

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const globals = read('../../app/globals.css');
const fontFaces = read('../../app/fonts.css');
const layout = read('../../app/layout.tsx');

/** The text of the first rule that starts with `selector` (up to its closing brace). */
function rule(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) {
    throw new Error(`rule not found: ${selector}`);
  }
  return css.slice(start, css.indexOf('}', start) + 1);
}

describe('fonts (U15 AC3)', () => {
  it('declares Barlow, Barlow Semi Condensed and IBM Plex Mono with the Vietnamese subset', () => {
    for (const family of ['Barlow', 'Barlow Semi Condensed', 'IBM Plex Mono']) {
      expect(fontFaces).toContain(`font-family: '${family}'`);
    }
    for (const subset of ['latin', 'latin-ext', 'vietnamese']) {
      expect(fontFaces).toContain(`-${subset}-`);
    }
    // The Vietnamese ranges that carry the tone marks stay with the subset that has the glyphs.
    expect(fontFaces).toMatch(
      /vietnamese-400-normal\.woff2'\) format\('woff2'\);\s*unicode-range:\s+[^;]*U\+1EA0-1EF9/,
    );
  });

  it('swaps the font in and loads only files of the repository', () => {
    const urls = [...fontFaces.matchAll(/url\('([^']+)'\)/g)].map((match) => match[1]!);

    expect(urls.length).toBe(27);
    for (const url of urls) {
      expect(url).toMatch(/^\.\/fonts\/[a-z0-9-]+\.woff2$/);
      expect(existsSync(fileURLToPath(new URL(`../../app/${url}`, import.meta.url))), url).toBe(
        true,
      );
    }
    expect(fontFaces).not.toMatch(/https?:\/\//);
    expect((fontFaces.match(/font-display: swap;/g) ?? []).length).toBe(27);
  });

  it('is loaded by the layout, which no longer uses Geist or next/font', () => {
    expect(layout).toContain("import './fonts.css';");
    expect(layout).not.toMatch(/geist|next\/font/i);
  });

  it('is served from the site itself: the policy keeps font-src self and allows no Google origin', () => {
    const policy = contentSecurityPolicy({ nonce: 'n', development: false });

    expect(policy).toContain("font-src 'self'");
    expect(policy).not.toMatch(/googleapis|gstatic/);
  });
});

describe('type scale (U15 AC5)', () => {
  it('sets every heading in the display face with no letter spacing', () => {
    const base = globals.slice(globals.indexOf('h1,\n  h2,\n  h3,\n  h4 {'));
    const block = base.slice(0, base.indexOf('}'));

    expect(block).toContain('font-family: var(--pf-font-display)');
    expect(block).toContain('letter-spacing: 0');
  });

  it.each([
    ['h1', 1.14],
    ['h2', 1.18],
  ])('keeps the line height of %s at %s or more', (tag, minimum) => {
    const start = globals.indexOf(`\n  ${tag} {`);
    const block = globals.slice(start, globals.indexOf('}', start));
    const value = Number(/line-height:\s*([\d.]+)/.exec(block)?.[1]);

    expect(value).toBeGreaterThanOrEqual(minimum);
  });

  it('never sets a line height under 1.14 on a heading of a page', () => {
    for (const selector of ['.page h1', '.page h2', '.page h3']) {
      const value = Number(/line-height:\s*([\d.]+)/.exec(rule(globals, selector))?.[1]);
      expect(value, selector).toBeGreaterThanOrEqual(1.14);
    }
  });

  it('sizes the body at 1.125rem with a 1.62 line and the lead at 1.25rem', () => {
    expect(globals).toMatch(/font-size: 1\.125rem;\s*line-height: 1\.62;/);
    expect(rule(globals, '.lead')).toContain('font-size: 1.25rem');
  });
});

describe('buttons, focus and links (U15 AC15)', () => {
  it('draws a 3px focus ring, 3px away, on every focusable element', () => {
    const block = rule(globals, ':focus-visible');

    expect(block).toContain('outline: 3px solid var(--pf-focus-ring)');
    expect(block).toContain('outline-offset: 3px');
  });

  it('keeps the label readable on every hover of a button', () => {
    expect(rule(globals, '.button-primary:hover')).toContain('background: var(--pf-primary-hover)');
    expect(rule(globals, '.button-primary:hover')).toContain(
      'color: var(--pf-primary-hover-foreground)',
    );
    const outlined = rule(globals, '.button-secondary:hover');
    expect(outlined).toContain('background: var(--pf-card-foreground)');
    expect(outlined).toContain('color: var(--pf-background)');
  });

  it('keeps a touch target of 44px and underlines links by 2px, 5px away', () => {
    expect(rule(globals, 'a.button,\n.button')).toContain('min-height: 3rem');
    const link = rule(globals, '.page :where(p a, li a)');
    expect(link).toContain('text-decoration-thickness: 2px');
    expect(link).toContain('text-underline-offset: 5px');
  });

  it('never uses the signal colour as text: accent text uses --pf-accent', () => {
    for (const selector of ['.button-ghost']) {
      const block = rule(globals, selector);
      expect(block, selector).not.toMatch(/(^|[^-])color: var\(--pf-primary\)/m);
      expect(block, selector).toContain('color: var(--pf-accent)');
    }
  });
});
