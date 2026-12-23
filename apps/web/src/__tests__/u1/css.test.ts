// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const globals = read('../../app/globals.css');
const theme = read('../../app/web-theme.css');
const frame = read('../../app/frame.css');
const home = read('../../app/home.css');
const projectsCss = read('../../app/projects.css');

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
    expect(rule(home, '.hero')).not.toContain('reveal');
  });
});

describe('no outside resource (FR5.3, NFR4)', () => {
  it.each([
    ['globals.css', globals],
    ['web-theme.css', theme],
    ['frame.css', frame],
    ['home.css', home],
    ['projects.css', projectsCss],
  ])('%s loads no address from another origin', (_name, css) => {
    expect(css).not.toMatch(/https?:\/\//);
    expect(css).not.toMatch(/url\(\s*['"]?\/\//);
  });

  it('the stylesheets have no url() at all', () => {
    for (const css of [globals, frame, home, projectsCss]) {
      expect(css).not.toMatch(/url\(/);
    }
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

describe('header and bar of tabs (U15, AC6)', () => {
  it('fixes the header at the top, with the height of one variable', () => {
    const header = rule(frame, '.site-header');
    expect(header).toContain('position: fixed');
    expect(header).toContain('height: var(--header-height)');
  });

  it('does not hide the header on scroll', () => {
    expect(frame).not.toContain('data-hidden');
    expect(globals).not.toContain('data-hidden');
  });

  it('shows the menu from 48rem and the bar of tabs only below it', () => {
    expect(rule(frame, '.main-nav')).toContain('display: none');
    expect(atRule(frame, '@media (min-width: 48rem)')).toContain('.main-nav');
    expect(atRule(frame.slice(frame.indexOf('.tab-bar {')), '@media (min-width: 48rem)')).toContain(
      'display: none',
    );
    expect(rule(frame, '.tab-bar')).toContain('env(safe-area-inset-bottom');
  });

  it('gives every control of the header a target of at least 2.75rem', () => {
    expect(rule(frame, '.lang-switch,\n.theme-toggle')).toContain('min-height: 2.75rem');
    expect(rule(frame, '.lang-switch,\n.theme-toggle')).toContain('min-width: 2.75rem');
    expect(rule(frame, '.main-nav-list a')).toContain('min-height: 2.75rem');
    expect(rule(frame, '.tab-list a')).toContain('min-height: var(--tab-height)');
    expect(rule(frame, '.site-footer a')).toContain('min-height: 2.75rem');
  });

  it('has no colour picker and nothing of the old dock', () => {
    for (const old of [
      '.site-dock',
      '.dock-link',
      '.dock-list',
      '.dock-tools',
      'ft-pal',
      '.menu-button',
    ]) {
      expect(frame + globals, old).not.toContain(old);
    }
  });
});

describe('room for the bar of tabs (U15)', () => {
  it('is the bar and the safe area on a small screen, and nothing above 48rem', () => {
    expect(globals).toContain('--bottom-clearance: 0px;');
    expect(atRule(globals, '@media (max-width: 47.99rem)')).toContain(
      '--bottom-clearance: calc(var(--tab-height) + env(safe-area-inset-bottom, 0px))',
    );
  });

  it('is used by the footer and by the scroll padding, and the header by the top padding', () => {
    expect(rule(frame, '.site-footer')).toContain('var(--bottom-clearance)');
    expect(rule(globals, 'html')).toContain('scroll-padding-bottom: var(--bottom-clearance)');
    expect(rule(globals, 'html')).toContain('scroll-padding-top');
    expect(rule(globals, '.site-main')).toContain('var(--header-height)');
  });

  it('scrolls smoothly only when motion is allowed', () => {
    expect(rule(globals, 'html')).toContain('scroll-behavior: smooth');
    expect(atRule(frame, '@media (prefers-reduced-motion: reduce)')).toContain(
      'scroll-behavior: auto',
    );
  });
});

describe('the tool board (U15, AC7)', () => {
  it('stops its movement when less motion is asked for', () => {
    const reduced = atRule(
      home.slice(home.indexOf('.tool-out')),
      '@media (prefers-reduced-motion: reduce)',
    );
    expect(reduced).toContain('transition: none');
  });

  it('draws the board and the tool that is out from the board tokens', () => {
    expect(rule(home, '.wall-board')).toContain('var(--pf-board)');
    expect(rule(home, '.tool-out .sp:not(.nb)')).toContain('var(--pf-on-board)');
    expect(rule(home, '.tool-out .tool-body')).toContain('translateY(-14px)');
  });

  it('keeps the board to 16rem on a small screen', () => {
    expect(atRule(home, '@media (max-width: 47.99rem)')).toContain('max-width: 16rem');
  });
});

describe('long names (FR6.2)', () => {
  it('lets the title and the lines of the hero break anywhere', () => {
    expect(rule(home, '.hero h1')).toContain('overflow-wrap: anywhere');
    expect(rule(home, '.hero-role')).toContain('overflow-wrap: anywhere');
    expect(rule(home, '.hero-summary')).toContain('overflow-wrap: anywhere');
  });
});
