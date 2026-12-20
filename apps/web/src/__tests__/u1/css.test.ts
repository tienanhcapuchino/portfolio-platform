// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const globals = read('../../app/globals.css');
const theme = read('../../app/web-theme.css');

/** The text of the first rule that starts with `selector` (up to its closing brace). */
function rule(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) {
    throw new Error(`rule not found: ${selector}`);
  }
  return css.slice(start, css.indexOf('}', start) + 1);
}

/** The body of the at-rule that starts with `header`, braces balanced. */
function atRule(css: string, header: string): string {
  const start = css.indexOf(header);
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

/** Every block that starts with `header`, joined: a stylesheet can ask for less motion in several places. */
function allAtRules(css: string, header: string): string {
  const blocks: string[] = [];
  let from = 0;
  for (let at = css.indexOf(header, from); at >= 0; at = css.indexOf(header, from)) {
    const block = atRule(css.slice(at), header);
    blocks.push(block);
    from = at + block.length;
  }
  return blocks.join('\n');
}

describe('.reveal (FR5.1)', () => {
  it('is not animated: the content is always fully visible', () => {
    expect(globals).not.toContain('reveal-blur-fade');
    expect(globals).not.toMatch(/animation-timeline/);
    const rest = globals
      .replace(atRule(globals, '@media (prefers-reduced-motion: reduce)'), '')
      .replace(atRule(globals, '@media print'), '');
    expect(rest).not.toMatch(/\.reveal\s*[{,]/);
  });

  it('has no malformed at-rule and no keyframes that nothing uses', () => {
    // A name typed twice (`@keyframes@keyframes x`) is ignored by the browser, and a search for the
    // right name still finds it as a substring, so it is checked on its own.
    expect(globals).not.toMatch(/@[a-z-]+@/);
    for (const [, name] of globals.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
      const uses = globals.split(new RegExp(`animation[^;]*\\b${name}\\b`)).length - 1;
      expect(uses, `@keyframes ${name} is never used`).toBeGreaterThan(0);
    }
  });

  it('shows every block on paper', () => {
    expect(atRule(globals, '@media print')).toContain('.reveal');
  });

  it('turns the animation off and shows the content when less motion is asked for', () => {
    const reduced = atRule(globals, '@media (prefers-reduced-motion: reduce)');
    expect(reduced).toContain('.reveal');
    expect(reduced).toContain('animation: none');
    expect(reduced).toContain('opacity: 1');
  });

  it('is not used by the hero', () => {
    expect(rule(globals, '.hero')).not.toContain('reveal');
  });
});

describe('dotted grid of the hero (FR5.3)', () => {
  it('is a repeated radial gradient faded out with a mask', () => {
    const grid = rule(globals, '.hero::before');
    expect(grid).toContain('radial-gradient');
    expect(grid).toContain('background-size');
    expect(grid).toContain('mask-image');
  });

  it('does not take clicks from the content', () => {
    expect(rule(globals, '.hero::before')).toContain('pointer-events: none');
  });
});

describe('no outside resource (FR5.3, NFR4)', () => {
  it.each([
    ['globals.css', globals],
    ['web-theme.css', theme],
  ])('%s loads no address from another origin', (_name, css) => {
    expect(css).not.toMatch(/https?:\/\//);
    expect(css).not.toMatch(/url\(\s*['"]?\/\//);
  });

  it('globals.css has no url() at all except none', () => {
    expect(globals).not.toMatch(/url\(/);
  });

  it('only imports the packages and the theme it needs', () => {
    const imports = [...globals.matchAll(/@import\s+'([^']+)'/g)].map((match) => match[1]);
    expect(imports).toEqual([
      'tailwindcss',
      '@portfolio/design-tokens/tokens.css',
      '@portfolio/design-tokens/tailwind.css',
      './web-theme.css',
    ]);
  });
});

describe('dock (FR3.1, FR5.2)', () => {
  it('is fixed at the bottom with a fixed height and never wider than the screen minus 32px', () => {
    const dock = rule(globals, '.site-dock');
    expect(dock).toContain('position: fixed');
    expect(dock).toContain('height: var(--dock-height)');
    expect(dock).toContain('max-width: calc(100% - 2rem)');
    expect(dock).toContain('env(safe-area-inset-bottom');
  });

  it('slides away and leaves the tab order when hidden', () => {
    const hidden = rule(globals, '.site-dock[data-hidden]');
    expect(hidden).toContain('translateY');
    expect(hidden).toContain('visibility: hidden');
  });

  it('has no transition when less motion is asked for', () => {
    const reduced = allAtRules(globals, '@media (prefers-reduced-motion: reduce)');
    expect(reduced).toContain('.site-dock');
    expect(reduced).toContain('transition: none');
  });

  it('falls back to a solid card when backdrop-filter is missing', () => {
    expect(rule(globals, '.site-dock')).toContain('background: var(--pf-card)');
    expect(atRule(globals, '@supports (backdrop-filter')).toContain('backdrop-filter: blur');
  });

  it('keeps every entry at least 44px', () => {
    expect(rule(globals, '.dock-link,\n.lang-switch,\n.theme-toggle')).toContain(
      'min-width: 2.75rem',
    );
    expect(rule(globals, '.dock-link,\n.lang-switch,\n.theme-toggle')).toContain(
      'min-height: 2.75rem',
    );
  });

  it('does not keep the old header, the menu button or the drawer', () => {
    for (const old of [
      '.site-header',
      '.menu-button',
      '.nav-panel',
      '.site-nav',
      '.header-tools',
    ]) {
      expect(globals, old).not.toContain(old);
    }
  });
});

describe('room for the dock (FR3.3)', () => {
  it('is one value: dock height, 16px gap, 24px air and the safe area', () => {
    expect(globals).toContain(
      '--dock-clearance: calc(var(--dock-height) + 1rem + 1.5rem + env(safe-area-inset-bottom, 0px))',
    );
  });

  it('is used by the footer and by the scroll padding', () => {
    expect(rule(globals, '.site-footer')).toContain('var(--dock-clearance)');
    expect(rule(globals, 'html')).toContain('scroll-padding-bottom: var(--dock-clearance)');
  });
});

describe('long names (FR6.2)', () => {
  it('lets the title and the lines of the hero break anywhere', () => {
    expect(rule(globals, '.hero h1')).toContain('overflow-wrap: anywhere');
    expect(rule(globals, '.hero-headline')).toContain('overflow-wrap: anywhere');
    expect(rule(globals, '.hero-summary')).toContain('overflow-wrap: anywhere');
  });
});
