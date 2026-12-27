import type { Page } from '@playwright/test';
import { configure, flowBlock, loanBlock } from '../../../packages/flow-sim/src/proto-stage';

// The pictures of the simulations drawn with the code of the site, and the measure of their words. Shared by the specs of
// lot 13 (sizes) and lot 16 (wider text spacing).

export const STEPS = 10;
export const FIGURES = [
  ['envelope', { renderer: 'envelope' }],
  ['pc-grid', { renderer: 'pc-grid' }],
  ['two-tanks', { renderer: 'two-tanks' }],
  ['factory', { renderer: 'systems', scene: 'factory' }],
  ['nvr', { renderer: 'systems', scene: 'nvr' }],
  ['lanes', { renderer: 'systems', scene: 'lanes' }],
] as const;
// What sticks to the screen and would cover a picture of a figure.
export const BARE =
  '.site-header, .tab-bar, .flow-cap, .flow-ctl { visibility: hidden !important; }';
export type Figure = (typeof FIGURES)[number][0] | 'cabinet';

function markup(figure: Figure, lang: 'en' | 'vi'): string {
  const words = ['Step', 'What happens at this step.'];
  const steps = Array.from({ length: STEPS }, () => ({
    en: words,
    vi: words,
    btn: ['Next', 'Tiếp'],
    log: [],
    p: [0, 0],
    on: [],
    run: [],
  }));
  const flows = Object.fromEntries(
    FIGURES.map(([name, flow]) => [`${name}-sample`, { ...flow, steps }]),
  );
  configure({ lang, reduce: true, flows, loan: steps });
  return figure === 'cabinet' ? loanBlock() : flowBlock(`${figure}-sample`);
}

export async function open(
  page: Page,
  lang: 'en' | 'vi',
  width: number,
  slug = 'sample-full',
): Promise<void> {
  await page.setViewportSize({ width, height: width === 320 ? 640 : width === 360 ? 740 : 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${lang === 'vi' ? '/vi' : ''}/projects/${slug}`, {
    waitUntil: 'networkidle',
  });
  await page.addStyleTag({ content: '* { transition: none !important; }' });
  await page.evaluate(async () => document.fonts.ready);
}

export async function place(page: Page, figure: Figure, lang: 'en' | 'vi'): Promise<void> {
  await page.locator('.flow').evaluate(
    (el, html) => {
      el.outerHTML = html;
    },
    markup(figure, lang),
  );
}

/** The classes of step k, as `firstPicture` gives those of step 0: all words that step shows, and lit boxes. */
export async function step(page: Page, k: number, hold: string | null): Promise<void> {
  await page.evaluate(
    ([at, cls]) => {
      for (const svg of Array.from(document.querySelectorAll('.flow .stg'))) {
        svg.classList.remove('no-stock', 'db-down');
        if (cls) svg.classList.add(cls);
        svg.querySelectorAll('[data-from],[data-to]').forEach((el) => {
          const e = el as SVGElement;
          e.classList.toggle('vis', at! >= +(e.dataset.from ?? -1) && at! <= +(e.dataset.to ?? 99));
        });
        svg.querySelectorAll('[data-show]').forEach((e) => {
          e.classList.toggle('vis', +(e as SVGElement).dataset.show! === at);
        });
      }
      document.querySelector('.loan-cab')?.setAttribute('data-st', String(at! % 5));
    },
    [k, hold] as const,
  );
}

export interface Found {
  /** The smallest size on screen of a word that shows, in CSS pixels; 99 when nothing shows. */
  readonly smallest: number;
  readonly problems: string[];
}

export const measure = (page: Page): Promise<Found> =>
  page.evaluate(() => {
    let smallest = 99;
    const problems: string[] = [];
    const shows = (el: Element): boolean => {
      for (let e: Element | null = el; e && e.tagName !== 'BODY'; e = e.parentElement) {
        const css = getComputedStyle(e);
        if (css.display === 'none' || css.visibility === 'hidden' || Number(css.opacity) < 0.05) {
          return false;
        }
      }
      return true;
    };
    const pictures = Array.from(document.querySelectorAll('.flow .stg, .loan-cab svg'));
    for (const svg of pictures) {
      if (getComputedStyle(svg).display === 'none') continue;
      const frame = svg.getBoundingClientRect();
      const holders = Array.from(
        svg.querySelectorAll(
          '.g-n rect.bg, .g-w rect.bg, rect.rc-tile, .sg-badge rect, rect.lc-lcd, rect.sg-card',
        ),
      )
        .filter(shows)
        .map((r) => r.getBoundingClientRect());
      const words = (Array.from(svg.querySelectorAll('text')) as SVGTextElement[]).filter(
        (t) => t.textContent!.trim() !== '' && shows(t),
      );
      const boxes = words.map((t) => {
        const ctm = t.getScreenCTM()!;
        const size = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(ctm.c, ctm.d);
        smallest = Math.min(smallest, size);
        const r = t.getBoundingClientRect();
        // The box of a line of text has room above and below the letters that lines next to it share.
        const air = size * 0.22;
        return {
          name: `${t.getAttribute('class') ?? 'text'} "${t.textContent}"`,
          size,
          left: r.left,
          right: r.right,
          top: r.top + air,
          bottom: r.bottom - air,
        };
      });
      // The bars of a chart and the names of its rows stand side by side: a word may not run into a bar.
      const bars = Array.from(svg.querySelectorAll('rect.an-bar'))
        .filter(shows)
        .map((r) => r.getBoundingClientRect());
      boxes.forEach((box, i) => {
        if (
          bars.some(
            (bar) =>
              Math.min(box.right, bar.right) - Math.max(box.left, bar.left) > 1 &&
              Math.min(box.bottom, bar.bottom) - Math.max(box.top, bar.top) > 1,
          )
        ) {
          problems.push(`over a bar: ${box.name}`);
        }
        // Lines of one word group are at least one letter apart, or their accents touch.
        const gap = parseFloat(getComputedStyle(words[i]!).fontSize);
        if (
          Array.from(words[i]!.querySelectorAll('tspan[dy]')).some(
            (l) => Number(l.getAttribute('dy')) < gap,
          )
        ) {
          problems.push(`lines too close: ${box.name}`);
        }
        if (box.size < 12) problems.push(`small ${box.size.toFixed(2)}px: ${box.name}`);
        if (box.left < frame.left - 1 || box.right > frame.right + 1) {
          problems.push(`outside the picture: ${box.name}`);
        }
        const x = (box.left + box.right) / 2;
        const y = (box.top + box.bottom) / 2;
        const holder = holders
          .filter((h) => x > h.left && x < h.right && y > h.top && y < h.bottom)
          .sort((a, b) => a.width * a.height - b.width * b.height)[0];
        if (holder && (box.left < holder.left - 1 || box.right > holder.right + 1)) {
          problems.push(`wider than its box: ${box.name}`);
        }
        // The letters keep clear of the lower edge of their box (2 units of the drawing at least).
        if (holder && (box.top < holder.top - 1 || box.bottom > holder.bottom - 2)) {
          problems.push(`taller than its box: ${box.name}`);
        }
        if (words[i]!.classList.contains('fl-t')) {
          for (const other of boxes.slice(i + 1)) {
            const apart = Math.max(other.left - box.right, box.left - other.right);
            if (other.name.startsWith('fl-t ') && Math.abs(other.top - box.top) < 2 && apart < 6) {
              problems.push(`names run together: ${box.name} and ${other.name}`);
            }
          }
        }
        for (const other of boxes.slice(i + 1)) {
          if (
            Math.min(box.right, other.right) - Math.max(box.left, other.left) > 1 &&
            Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1
          ) {
            problems.push(`over another word: ${box.name} and ${other.name}`);
          }
        }
      });
    }
    return { smallest, problems };
  });

/** Every step of a figure, and the states where something is out of order. */
export async function walk(page: Page): Promise<Found> {
  let smallest = 99;
  const problems = new Set<string>();
  for (const hold of [null, 'no-stock', 'db-down']) {
    for (let k = 0; k < STEPS; k++) {
      await step(page, k, hold);
      const found = await measure(page);
      smallest = Math.min(smallest, found.smallest);
      found.problems.forEach((p) => problems.add(p));
    }
  }
  return { smallest: Math.round(smallest * 100) / 100, problems: [...problems] };
}
