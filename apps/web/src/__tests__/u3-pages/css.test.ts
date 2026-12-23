// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const globals = read('../../app/globals.css');
const projects = read('../../app/projects.css');
const cv = read('../../app/cv.css');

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

  it('fills the selected chip with the text colour', () => {
    const selected = rule(globals, ".tag-filter a[data-active='true']");

    expect(selected).toContain('background: var(--pf-foreground)');
    expect(selected).toContain('color: var(--pf-background)');
  });

  it('turns the border to the text colour on hover', () => {
    expect(rule(globals, '.tag-filter a:hover')).toContain('var(--pf-foreground)');
  });
});

describe('project detail (FR2.2, FR6.2)', () => {
  it('has a reading column of 44rem', () => {
    expect(rule(globals, '.reading')).toContain('max-width: 44rem');
  });

  it('wraps a long title instead of widening the page', () => {
    expect(rule(globals, '.page h1')).toContain('overflow-wrap: anywhere');
  });

  it('scrolls code blocks and tables inside their own box', () => {
    expect(rule(globals, '.code-block pre,\n.table-scroll')).toContain('overflow-x: auto');
  });
});

describe('project list and case study (U15, AC8)', () => {
  it('puts the three featured cases in a row from 56rem, and a border of the accent on hover', () => {
    expect(rule(projects, '.pj-feat')).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(atRule(projects, '@media (min-width: 56rem)')).toContain('repeat(3, minmax(0, 1fr))');
    expect(rule(projects, '.pj-card:hover,\n.pj-card:focus-within')).toContain('var(--pf-accent)');
  });

  it('shows the small picture of a row only from 52rem, and wraps a long name', () => {
    expect(rule(projects, '.irow .thumb')).toContain('display: none');
    expect(
      atRule(projects.slice(projects.indexOf('.irow .thumb')), '@media (min-width: 52rem)'),
    ).toContain('display: block');
    expect(rule(projects, '.irow')).toContain('overflow-wrap: anywhere');
    expect(rule(projects, '.irow .n')).toContain('var(--pf-font-mono)');
  });

  it('cuts the name in the breadcrumb at 34 characters with an ellipsis, on one line', () => {
    const here = rule(projects, '.crumb-here');
    expect(here).toContain('max-width: 34ch');
    expect(here).toContain('text-overflow: ellipsis');
    expect(here).toContain('white-space: nowrap');
    expect(rule(projects, '.crumbs a')).toContain('min-height: 2.75rem');
  });

  it('keeps the cover whole in its frame, with a blurred copy behind it', () => {
    const frame = rule(projects, '.pd-pic');
    expect(frame).toContain('padding: 0.6rem');
    expect(frame).toContain('border-radius: 14px');
    expect(rule(projects, '.pd-pic .project-cover')).toContain('object-fit: contain');
    const fill = rule(projects, '.pd-fill');
    expect(fill).toContain('blur(26px)');
    expect(fill).toContain('saturate(0.85)');
    expect(fill).toContain('opacity: 0.55');
  });

  it('makes the table of contents sticky below the header from 60rem, and a row of chips below it', () => {
    expect(rule(projects, '.pbody .toc')).toContain('position: sticky');
    expect(rule(projects, '.pbody .toc')).toContain('var(--header-height)');
    expect(atRule(projects, '@media (min-width: 60rem)', projects.indexOf('.pbody {'))).toContain(
      '14rem',
    );
    expect(
      atRule(projects, '@media (max-width: 59.99rem)', projects.indexOf('.pbody .toc a {')),
    ).toContain('border-radius');
  });

  it('loads nothing from another origin', () => {
    expect(projects).not.toMatch(/https?:\/\/|url\(/);
  });
});

describe('CV accordion and print (U15, AC12)', () => {
  it('puts the roles in a sheet, and gives the toggle square a 44px target', () => {
    expect(rule(cv, '.cv-sheet')).toContain('border: 1px solid var(--pf-border)');
    expect(rule(cv, '.cv-pm')).toContain('width: 2.75rem');
    expect(rule(cv, '.cv-pm')).toContain('height: 2.75rem');
    expect(rule(cv, '.cv-role-body')).toContain('overflow-wrap: anywhere');
  });

  it('writes the current label as a small tag in the soft colour', () => {
    expect(rule(cv, '.cv-now')).toContain('background: var(--pf-primary-soft)');
    expect(rule(cv, '.cv-now')).toContain('border-radius: 4px');
  });

  it('lays the tools out in three columns of shelves that are not split', () => {
    expect(rule(cv, '.cv-peg')).toContain('columns: 3 14rem');
    expect(rule(cv, '.cv-shelf')).toContain('break-inside: avoid');
  });

  it('on paper: opens every role, keeps a role on one page, and hides the buttons', () => {
    const print = atRule(cv, '@media print');

    expect(print).toContain('background: #fff');
    expect(print).toContain('break-inside: avoid');
    expect(print).toContain('::details-content');
    expect(print).toContain('content-visibility: visible');
    expect(print).toContain('display: none !important');
  });

  it('keeps the header, the bar of tabs and the footer off paper', () => {
    const frameCss = read('../../app/frame.css');
    const print = atRule(frameCss, '@media print');

    for (const part of ['.site-header', '.tab-bar', '.site-footer']) {
      expect(print).toContain(part);
    }
    expect(projects).not.toMatch(/https?:\/\/|url\(/);
    expect(cv).not.toMatch(/https?:\/\/|url\(/);
  });
});

describe('contact page (U15, AC12)', () => {
  it('has the slip and the other ways side by side from 56rem, one column below', () => {
    expect(rule(globals, '.contact-grid')).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(
      atRule(globals, '@media (min-width: 56rem)', globals.indexOf('\n.contact-grid {')),
    ).toContain('minmax(0, 7fr) minmax(0, 5fr)');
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
