// @vitest-environment jsdom
import type { FlowScenario } from '@portfolio/api-client';
import { Simulation, parseFlow } from '@portfolio/flow-sim';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

/*
 * jsdom lays nothing out, so the width of a label is the sum of the advances of Barlow, the face of the site, measured
 * once in a browser (per 100px of type). A letter with a mark is as wide as the letter itself.
 */
const CHARS = ` !"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_\`abcdefghijklmnopqrstuvwxyz{|}~đĐơƠưƯ·–’…`;
const ADVANCES = {
  500: [
    20, 32.8, 29.7, 66.9, 56.3, 83.9, 67.5, 14.5, 29.1, 29.1, 39.8, 49.5, 26.4, 40, 27.5, 42.6,
    56.6, 35.2, 54.4, 52.4, 57, 52.3, 52.3, 48.1, 52.7, 52.5, 34.8, 31.2, 49.5, 49.5, 49.5, 48.2,
    82.3, 63, 62.4, 60.7, 61.8, 59.8, 56.5, 61.3, 64.5, 26, 57.9, 61.6, 57, 71.5, 67.3, 62.2, 59.3,
    58.2, 61.3, 58.8, 57.4, 64.1, 60.1, 87.8, 60.4, 58.5, 55.1, 39.3, 42.6, 39.3, 45.8, 49.8, 20.9,
    51.7, 55.3, 52.6, 55.3, 53.6, 36.7, 54.3, 54.2, 25.5, 24.8, 51.2, 23.5, 82.6, 54.2, 55.5, 55.8,
    55.8, 37.1, 48.7, 36.9, 53.8, 49.1, 74.3, 49.9, 47.6, 45.1, 32.9, 17.9, 32.9, 51.3, 55.3, 67.8,
    54.1, 62.2, 54.1, 64.1, 21.9, 46, 16.3, 81.5,
  ],
  600: [
    20, 33.5, 32.5, 67.7, 56.7, 83.3, 68.8, 15.5, 31.6, 31.6, 39.8, 49.1, 26.5, 40.4, 27.3, 44.7,
    56.8, 35.3, 55.1, 53.1, 58.5, 53, 52.9, 48.8, 53.3, 52.7, 35.5, 31.4, 49.1, 49.1, 49.1, 50,
    82.1, 64.8, 62.2, 60.8, 61.8, 59.2, 56.3, 61.3, 63.7, 26.2, 58.1, 62, 57.1, 71.5, 66.9, 62.1,
    59.5, 58.7, 61.3, 59.1, 57.9, 63.6, 61, 87.8, 61.6, 59.9, 55.4, 40.3, 44.7, 40.3, 46.5, 50.9,
    21.9, 52.2, 55.9, 53.1, 55.9, 54.1, 37.6, 54.9, 54.4, 25.5, 25.1, 52.2, 23.9, 82.9, 54.4, 55.6,
    56.3, 56.3, 37.6, 49.3, 37.4, 54.1, 50.4, 76.1, 51.6, 48.9, 45.5, 35, 19, 35, 52.2, 55.9, 67.4,
    54.5, 62.1, 54.4, 63.6, 22.6, 46.7, 18.1, 83.1,
  ],
} as const;

const width = (text: string, weight: 500 | 600, size: number) =>
  [...text.normalize('NFC')].reduce((sum, char) => {
    const at = CHARS.indexOf(char);
    const index = at >= 0 ? at : CHARS.indexOf(char.normalize('NFD')[0]!);
    if (index < 0) {
      throw new Error(`no advance for "${char}"`);
    }
    return sum + (ADVANCES[weight][index]! * size) / 100;
  }, 0);

/*
 * The largest sizes of `site-v7.css` and `globals.css`: the wide picture at 1440, the narrow one at 390. The small words of
 * the wide factory and lanes pictures are 16px where the column is narrow (`--gs`), 14px otherwise.
 */
const sizes = (scene: string) => ({
  wd: { ti: 16, su: scene === 'nvr' ? 14 : 16 },
  nr: { ti: 14.5, su: 14 },
});
const MARGIN = 4;

const pair = (en: string) => ({ en, vi: en });
const scenario = (scene: string): FlowScenario => ({
  version: 1,
  renderer: 'systems',
  scene,
  title: pair('T'),
  note: pair('N'),
  steps: [{ on: [], run: [], title: pair('One'), text: pair('Text'), log: [] }],
  hold: {
    cls: 'x',
    before: 0,
    count: false,
    label: pair('L'),
    title: pair('H'),
    text: pair('H'),
    off: [],
    bad: [],
    on: [],
    run: [],
    log: [],
    more: [],
    backTitle: pair('B'),
    backText: pair('B'),
    backLog: [],
  },
  beforeAfter: [],
  staticCaption: pair('C'),
});

/** Every label of a box that comes nearer to the side of its box than the margin. */
function tight(scene: string, locale: 'en' | 'vi') {
  const flow = parseFlow(scenario(scene), locale, (path) => path)!;
  const page = new DOMParser().parseFromString(
    renderToStaticMarkup(<Simulation slug="s" flow={flow} locale={locale} />),
    'text/html',
  );
  const found: string[] = [];
  let measured = 0;
  for (const picture of ['wd', 'nr'] as const) {
    for (const box of page.querySelectorAll(`svg.stg.${picture} g.g-n`)) {
      // A box is a rectangle, or the cylinder of the database.
      const rect = box.querySelector(':scope > rect.bg');
      const lid = box.querySelector(':scope > ellipse.cy');
      const left = rect
        ? Number(rect.getAttribute('x'))
        : Number(lid!.getAttribute('cx')) - Number(lid!.getAttribute('rx'));
      const right =
        left + (rect ? Number(rect.getAttribute('width')) : 2 * Number(lid!.getAttribute('rx')));
      for (const text of box.querySelectorAll('text.ti, text.su')) {
        const kind = text.classList.contains('ti') ? 'ti' : 'su';
        const lines = text.querySelectorAll('tspan');
        for (const line of lines.length > 0 ? lines : [text]) {
          const words = line.textContent!;
          const long = width(words, kind === 'ti' ? 600 : 500, sizes(scene)[picture][kind]);
          const x = Number(line.getAttribute('x') ?? text.getAttribute('x'));
          const start = text.getAttribute('text-anchor') === 'middle' ? x - long / 2 : x;
          const room = Math.min(start - left, right - start - long);
          measured += 1;
          if (room < MARGIN) {
            found.push(`${picture} "${words}" ${room.toFixed(1)}px`);
          }
        }
      }
    }
  }
  expect(measured).toBeGreaterThan(10);
  return found;
}

describe('labels of the flow simulation (lot 18)', () => {
  it.each(
    ['factory', 'nvr', 'lanes'].flatMap((scene) => [
      [scene, 'en'] as const,
      [scene, 'vi'] as const,
    ]),
  )('keeps every label of the %s picture (%s) 4px inside its box', (scene, locale) => {
    expect(tight(scene, locale)).toEqual([]);
  });
});
