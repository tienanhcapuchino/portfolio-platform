// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const globals = read('../../app/globals.css');

/** The text of the first rule whose selector list is exactly `selector`, up to its closing brace. */
function rule(css: string, selector: string): string {
  const start = css.indexOf(`\n${selector} {`);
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

describe('strip of numbers (FR1.2)', () => {
  it('uses 9rem columns, so two fit side by side at 360px', () => {
    const strip = rule(globals, '.metrics-strip');

    expect(strip).toContain('repeat(auto-fit, minmax(9rem, 1fr))');
    // 2 columns x 144px + 16px gap must fit the 312px of content of a 360px screen.
    expect(2 * 9 * 16 + 16).toBeLessThanOrEqual(360 - 2 * 24);
  });

  it('leaves the numbers inside a project card at 10rem', () => {
    const metrics = rule(globals, '.metrics');

    expect(metrics).toContain('minmax(10rem, 1fr)');
    expect(globals).not.toMatch(/\.metrics-strip,\s*\.metrics\s*\{/);
  });

  it('shows the value in a monospace font', () => {
    expect(rule(globals, '.metrics-strip dd:first-of-type')).toContain('var(--pf-font-mono)');
  });
});

describe('long text (FR6.2)', () => {
  it.each([
    '.metrics-strip > div',
    '.project-card',
    '.tags li',
    '.timeline',
    '.skill-group',
    '.production',
  ])('%s may break anywhere', (selector) => {
    expect(rule(globals, selector)).toContain('overflow-wrap: anywhere');
  });
});

describe('project cards (FR2.3)', () => {
  it('highlights the border and lifts the card on hover with a separate translate property', () => {
    const hover = rule(globals, '.project-card:hover');

    expect(hover).toContain('border-color: var(--pf-primary)');
    expect(hover).toContain('translate: 0 -2px');
    expect(hover).toContain('box-shadow');
    expect(hover).not.toContain('transform');
  });

  it('keeps the border change but drops the lift when less motion is asked for', () => {
    const reduced = atRule(
      globals,
      '@media (prefers-reduced-motion: reduce)',
      globals.indexOf('.project-card:focus-within'),
    );

    expect(reduced).toContain('.project-card:hover');
    expect(reduced).toContain('translate: none');
    expect(reduced).not.toMatch(/\.project-card:hover\s*\{[^}]*border-color/);
  });

  it('shows the focus on the card without cutting the ring of the link', () => {
    expect(rule(globals, '.project-card:focus-within')).toContain('border-color');
    expect(rule(globals, '.project-card')).not.toContain('overflow: hidden');
  });

  it('has 1, 2 and 3 columns on a phone, a tablet and a desktop', () => {
    expect(rule(globals, '.project-grid')).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(
      atRule(globals, '@media (min-width: 48rem)', globals.indexOf('.project-grid')),
    ).toContain('repeat(2, minmax(0, 1fr))');
    expect(
      atRule(globals, '@media (min-width: 64rem)', globals.indexOf('.project-grid')),
    ).toContain('repeat(3, minmax(0, 1fr))');
  });
});

describe('.reveal keyframes (FR5.1)', () => {
  it('ends fully visible and leaves no filter or blur(0) behind', () => {
    const keyframes = atRule(globals, '@keyframes reveal-blur-fade');
    const end = keyframes.slice(keyframes.indexOf('to {'));

    expect(end).toContain('opacity: 1');
    expect(end).not.toContain('blur(0)');
    expect(end).not.toContain('filter: blur');
  });
});

describe('timeline and skills (FR1.5, FR1.6)', () => {
  it('draws the line and the dot with CSS only', () => {
    expect(rule(globals, '.timeline')).toContain('border-left');
    expect(rule(globals, '.timeline > li::before')).toContain("content: ''");
  });

  it('puts the skill groups in 1, 2 and 3 columns', () => {
    expect(rule(globals, '.skills')).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(atRule(globals, '@media (min-width: 48rem)', globals.indexOf('\n.skills {'))).toContain(
      'repeat(2, minmax(0, 1fr))',
    );
  });
});

describe('no outside resource (NFR4)', () => {
  it('loads no address with url() and none from another origin', () => {
    expect(globals).not.toMatch(/url\(/);
    expect(globals).not.toMatch(/https?:\/\//);
  });
});
