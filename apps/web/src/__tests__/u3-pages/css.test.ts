// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const globals = read('../../app/globals.css');

/**
 * The text of the first rule whose selector list is exactly `selector` (a line of a longer list that
 * ends the previous line with a comma does not count), up to its closing brace.
 */
function rule(css: string, selector: string): string {
  const needle = `\n${selector} {`;
  let start = css.indexOf(needle);
  while (start > 0 && css[start - 1] === ',') {
    start = css.indexOf(needle, start + 1);
  }
  if (start < 0) {
    throw new Error(`rule not found: ${selector}`);
  }
  return css.slice(start, css.indexOf('}', start) + 1);
}

/** The body of the at-rule that starts with `header`, braces balanced. */
function atRule(css: string, header: string, from = 0): string {
  const start = css.indexOf(header, from);
  if (start < 0) {
    throw new Error(`at-rule not found: ${header}`);
  }
  let depth = 0;
  for (let index = css.indexOf('{', start); index < css.length; index += 1) {
    if (css[index] === '{') {
      depth += 1;
    } else if (css[index] === '}') {
      depth -= 1;
      if (depth === 0) {
        return css.slice(start, index + 1);
      }
    }
  }
  throw new Error(`at-rule not closed: ${header}`);
}

describe('tag filter chips (FR2.1)', () => {
  it('keeps a tap target of 44px and lets a long tag wrap inside the chip', () => {
    const chip = rule(globals, '.tag-filter a');

    expect(chip).toContain('min-height: 2.75rem');
    expect(chip).toContain('overflow-wrap: anywhere');
    expect(chip).toContain('min-width: 0');
  });

  it('draws the selected chip with a light accent background, an accent border and a tick', () => {
    const selected = rule(globals, ".tag-filter a[data-active='true']");

    expect(selected).toContain('color-mix(in srgb, var(--pf-primary)');
    expect(selected).toContain('border-color: var(--pf-primary)');
    expect(selected).not.toMatch(/background:\s*var\(--pf-primary\);/);
    const tick = rule(globals, ".tag-filter a[data-active='true']::before");
    expect(tick).toContain('content:');
  });

  it('turns the border to the accent on hover', () => {
    expect(rule(globals, '.tag-filter a:hover')).toContain('var(--pf-accent)');
  });
});

describe('project detail (FR2.2, FR6.2)', () => {
  it('has a reading column of 44rem', () => {
    expect(rule(globals, '.reading')).toContain('max-width: 44rem');
  });

  it('wraps a long title instead of widening the page', () => {
    expect(rule(globals, '.page h1')).toContain('overflow-wrap: anywhere');
  });

  it('draws the link back as a 44px target with an arrow before the text', () => {
    expect(rule(globals, '.back-link')).toContain('min-height: 2.75rem');
    expect(rule(globals, '.back-link::before')).toContain('content:');
  });

  it('scrolls code blocks and tables inside their own box', () => {
    expect(rule(globals, '.code-block pre,\n.table-scroll')).toContain('overflow-x: auto');
  });
});

describe('CV header (FR4.1, FR6.2)', () => {
  it('stacks on a phone and has the download full width', () => {
    expect(rule(globals, '.page-header')).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(rule(globals, '.page-header .cv-download')).toContain('margin-top: 0');
    expect(rule(globals, '.page-header .cv-download .button')).toContain('width: 100%');
  });

  it('puts the download on the right from 640px, centred on the title', () => {
    const wide = atRule(globals, '@media (min-width: 40rem)', globals.indexOf('\n.page-header {'));

    expect(wide).toContain('grid-template-columns: minmax(0, 1fr) auto');
    expect(wide).toContain('align-items: center');
    expect(wide).toContain('width: auto');
  });
});

describe('error pages (FR3.6)', () => {
  it('draws the code large, in monospace and in the accent colour', () => {
    const code = rule(globals, '.error-code');

    expect(code).toContain('var(--pf-font-mono)');
    expect(code).toContain('var(--pf-accent)');
  });

  it('lays the actions out as a column of full-width buttons, then a centred row from 640px', () => {
    expect(rule(globals, '.error-page ul')).toContain('display: flex');
    expect(rule(globals, '.error-page ul a')).toContain('width: 100%');
    const wide = atRule(
      globals,
      '@media (min-width: 40rem)',
      globals.indexOf('\n.error-page ul {'),
    );
    expect(wide).toContain('justify-content: center');
  });
});

describe('new CSS of the unit (NFR4)', () => {
  it('loads nothing from another origin', () => {
    expect(globals).not.toMatch(/url\(\s*['"]?(https?:)?\/\//);
  });

  it('keeps its at-rules balanced', () => {
    expect(atRule(globals, '@media (min-width: 40rem)')).toContain('{');
  });
});
