import { expect, test, type Page } from '@playwright/test';
import { copyrightBreaks } from '../support/layout-measures';

// 12a: with the spacing a visitor may set (WCAG 1.4.12) nothing spills. The sample data has no figures for the home page, so
// the band of figures is drawn here with the markup of the server and long figures: what is measured is the layout.
const SPACING = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
p { margin-bottom: 2em !important; }`;

async function drawFigures(page: Page, figure: string): Promise<void> {
  await page.evaluate((value) => {
    const item = (label: string) =>
      `<li><a href="#"><b>${value}</b><span class="pf-l">${label}</span><small>Sample project</small></a></li>`;
    const band = document.createElement('section');
    band.className = 'pf';
    band.innerHTML = `<div class="wrap"><ul class="pf-g">${['Sample users', 'Sample orders a day', 'Sample devices'].map(item).join('')}</ul></div>`;
    document.querySelector('main')!.append(band);
  }, figure);
}

const pageWidth = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

const columns = (page: Page) =>
  page
    .locator('.pf-g > li')
    .evaluateAll(
      (items) => new Set(items.map((li) => Math.round(li.getBoundingClientRect().x))).size,
    );

for (const [path, figure] of [
  ['/', '40,000'],
  ['/vi', '40.000'],
] as const) {
  for (const width of [320, 390]) {
    test(`the home page holds wider text spacing, ${path} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path, { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: SPACING });
      await drawFigures(page, figure);

      expect(await pageWidth(page)).toBeLessThanOrEqual(0);
      const spilled = await page.locator('.pf-g > li').evaluateAll(
        (items) =>
          items.filter((li) => {
            const b = li.querySelector('b')!;
            const range = document.createRange();
            range.selectNodeContents(b);
            return (
              li.scrollWidth > li.clientWidth ||
              range.getBoundingClientRect().right > li.getBoundingClientRect().right + 1
            );
          }).length,
      );
      expect(spilled, 'figures wider than their cell').toBe(0);
      const me = await page
        .locator('.hz-me')
        .evaluate((el) => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]);
      expect(Math.max(...me), 'the label of the back end spills').toBeLessThanOrEqual(0);
    });
  }

  test(`the figures stay in two columns at the usual spacing, ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path, { waitUntil: 'networkidle' });
    await drawFigures(page, '1,200');
    expect(await columns(page)).toBe(2);
  });
}

for (const path of ['/cv', '/vi/cv', '/projects', '/vi/projects']) {
  test(`no sideways scroll with wider text spacing, ${path} at 320`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(path, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: SPACING });
    expect(await pageWidth(page)).toBeLessThanOrEqual(0);
  });
}

// The list of figures is clipped to hide the line of the first cell of a row; the frame of the focus of a link, 9 px around it
// (an outline of 3 px, 6 px away), has to stay inside what is left.
const FRAME = 9;

const frameCut = (page: Page) =>
  page.evaluate((frame) => {
    const link = document.activeElement!;
    const list = link.closest('.pf-g')!;
    // inset(top right bottom left), with the short forms of CSS.
    const [top = 0, right = top, bottom = top, left = right] = (
      getComputedStyle(list).clipPath.match(/-?[\d.]+(?=px)/g) ?? []
    ).map(Number);
    const box = list.getBoundingClientRect();
    const own = link.getBoundingClientRect();
    return {
      outline: getComputedStyle(link).outlineStyle,
      cut: Math.max(
        box.left + left - (own.left - frame),
        box.top + top - (own.top - frame),
        own.right + frame - (box.right - right),
        own.bottom + frame - (box.bottom - bottom),
      ),
    };
  }, FRAME);

for (const width of [390, 1440]) {
  test(`the frame of the focus of a figure is whole at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await drawFigures(page, '1,200');
    await page.evaluate(() => {
      const before = document.createElement('button');
      before.id = 'before-figures';
      before.textContent = 'start';
      document.querySelector('.pf-g')!.before(before);
    });
    await page.locator('#before-figures').focus();

    // The first cell, and on a narrow screen the third, which starts the second row.
    for (const cell of [1, 2, 3]) {
      await page.keyboard.press('Tab');
      if (cell === 2 || (cell === 3 && width !== 390)) continue;
      const found = await frameCut(page);
      expect(found.outline, `cell ${cell} shows its focus`).toBe('solid');
      expect(found.cut, `pixels cut off the frame of cell ${cell}`).toBeLessThanOrEqual(0);
    }
  });
}

// 14a: the line under the tool wall never ends on one word, borrowed or returned.
const lastLineWords = (page: Page) =>
  page.locator('#w-cap').evaluate((el) => {
    const node = el.firstChild!;
    const range = document.createRange();
    const tops = Array.from(node.textContent!.matchAll(/\S+/g), (word) => {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      return Math.round(range.getBoundingClientRect().top);
    });
    return tops.filter((top) => top === Math.max(...tops)).length;
  });

for (const path of ['/', '/vi']) {
  test(`the line of the tool wall ends on two words or more, ${path}`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' });
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      for (const button of [
        null,
        '#w-borrow',
        '#w-borrow',
        '#w-return',
        '#w-return',
        '#w-return',
      ]) {
        if (button && (await page.locator(button).isVisible())) await page.locator(button).click();
        const caption = await page.locator('#w-cap').textContent();
        expect.soft(await lastLineWords(page), `${width}: ${caption}`).toBeGreaterThanOrEqual(2);
      }
      await page.reload({ waitUntil: 'networkidle' });
    }
  });
}

// 14b: the route map and the figures of a case study, drawn with the markup of the server and the values of the live site (the
// sample data has neither a long label nor a long figure).
const ROUTE: readonly (readonly [
  number,
  number,
  number,
  number,
  number,
  string,
  string,
  string,
])[] = [
  [0, 2022, 8, 2026, 3, 'AvePoint', 'AvePoint', ''],
  [0, 2026, 4, 2026, 12, 'NTQ Solution', 'NTQ Solution', ''],
  [1, 2025, 10, 2026, 3, 'Smart Cabinet v1 to v2', 'Smart Cabinet v1 đến v2', ''],
  [2, 2026, 3, 2026, 5, 'PC QC', 'PC QC', 'sh'],
  [2, 2026, 7, 2026, 12, 'Factory server', 'Factory server', 'end'],
  [3, 2026, 5, 2026, 12, 'NVR, 32 cameras', 'NVR, 32 camera', 'end'],
];

/** The map as HomeSections draws it in the month `today` (months since year 0). */
async function drawRoute(page: Page, vi: boolean, today: number): Promise<void> {
  await page.evaluate(
    ([bars, inVietnamese, now]) => {
      const start = 2022 * 12 + 7;
      const split = 2025 * 12 + 6;
      const last = Math.max(now, 2026 * 12 + 11);
      const x = (month: number) =>
        month < split
          ? ((month - start) / (split - start)) * 34
          : 34 + ((month - split) / (last + 1 - split)) * 66;
      const spans = bars.map(([lane, fy, fm, ty, tm, en, viLabel, cls]) => {
        const a = x(fy * 12 + fm - 1);
        const b = x(en === 'NTQ Solution' ? now : ty * 12 + tm - 1);
        return `<span class="rm-s ft" style="--at:${a.toFixed(2)};left:${a.toFixed(2)}%;width:${(b - a).toFixed(2)}%;top:calc(${lane} * var(--lane))"><b${cls ? ` class="${cls}"` : ''}>${inVietnamese ? viLabel : en}</b></span>`;
      });
      // The years, with the classes the component gives the ones close to the word of today.
      const todayX = x(now);
      const lastYear = Math.floor(now / 12);
      const years = Array.from({ length: lastYear - 2022 }, (_, i) => 2023 + i).map((year) => {
        const at = x(year * 12);
        const before = todayX - at;
        const cls = before < 11 ? 'rm-y under' : before < 30 ? 'rm-y near' : 'rm-y';
        return `<span class="${cls}" style="left:${at.toFixed(2)}%">${year}</span>`;
      });
      const map = document.createElement('section');
      map.className = 'd-sec';
      map.innerHTML = `<div class="wrap d-split"><header><h2>Map</h2></header><div><figure class="rm rv in" id="drawn-map"><div class="rm-tracks"><span class="rm-k" style="top:0">${inVietnamese ? 'Đi làm' : 'Work'}</span><span class="rm-k" style="top:var(--lane)">Freelance</span></div><div class="rm-plot">${years.join('')}${spans.join('')}<span class="rm-today" style="left:${x(now).toFixed(2)}%"><i>${inVietnamese ? 'Hôm nay' : 'Today'}</i></span></div></figure></div></div>`;
      document.querySelector('#drawn-map')?.closest('section')?.remove();
      document.querySelector('main')!.append(map);
    },
    [ROUTE, vi, today] as const,
  );
}

const spilledWords = (page: Page, inside: string) =>
  page.locator(inside).evaluate((box) => {
    const edge = box.getBoundingClientRect();
    return Array.from(box.querySelectorAll('b, i, dt, dd'))
      .filter((el) => {
        const own = el.getBoundingClientRect();
        return (
          el.scrollWidth > el.clientWidth + (el.clientWidth ? 0 : Infinity) ||
          // The word of today hangs over its line, past the map by a hair at any spacing; the page check covers it.
          (el.tagName !== 'I' && (own.right > edge.right + 1 || own.left < edge.left - 1))
        );
      })
      .map((el) => el.textContent);
  });

for (const [path, vi] of [
  ['/', false],
  ['/vi', true],
] as const) {
  test(`the route map holds wider text spacing, ${path} at 320`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(path, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: SPACING });
    for (const [month, today] of [
      ['12/2026', 2026 * 12 + 11],
      ['01/2027', 2027 * 12],
    ] as const) {
      await drawRoute(page, vi, today);
      expect.soft(await pageWidth(page), month).toBeLessThanOrEqual(0);
      expect.soft(await spilledWords(page, '#drawn-map .rm-plot'), month).toEqual([]);
      const touching = await page.locator('#drawn-map .rm-s b').evaluateAll((labels) => {
        const boxes = labels.map(
          (b) => [b.textContent, b.getBoundingClientRect(), b.className === ''] as const,
        );
        return boxes.flatMap(([name, a, free], i) =>
          boxes
            .slice(i + 1)
            .filter(
              ([, b, other]) =>
                (free || other) &&
                a.left < b.right - 1 &&
                b.left < a.right - 1 &&
                a.top < b.bottom - 1 &&
                b.top < a.bottom - 1,
            )
            .map(([other]) => `${name} / ${other}`),
        );
      });
      expect.soft(touching, month).toEqual([]);
    }
  });

  test(`a label of the route map moves only when it would pass the edge, ${path}`, async ({
    page,
  }) => {
    await page.goto(path, { waitUntil: 'networkidle' });
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await drawRoute(page, vi, 2026 * 12 + 11);
      const found = await page.locator('#drawn-map .rm-s b:not([class])').evaluateAll((labels) =>
        labels.map((b) => {
          const edge = b.closest('.rm-plot')!.getBoundingClientRect().right;
          const bar = b.parentElement!.getBoundingClientRect();
          const own = b.getBoundingClientRect();
          return {
            moved: Math.round(own.left - bar.left),
            needed: Math.round(Math.min(0, edge - bar.left - own.width)),
          };
        }),
      );
      for (const { moved, needed } of found) {
        expect(Math.abs(moved - needed), `${width}`).toBeLessThanOrEqual(1);
      }
      // A wide screen has room for every label where its bar starts.
      if (width === 1440) expect(found.map((label) => label.moved)).toEqual([0, 0, 0]);
    }
  });

  test(`the figures of a case study hold wider text spacing, ${path} at 320`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(`${vi ? '/vi' : ''}/projects/sample-full`, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: SPACING });
    await page.locator('.pb-m').evaluate((list) => {
      list.innerHTML = [
        ['Team size', '20', ''],
        ['Users', '~40,000', ''],
        ['Duration', '02/2025 – 02/2026', 's'],
      ]
        .map(([dt, dd, cls]) => `<div><dt>${dt}</dt><dd class="${cls}">${dd}</dd></div>`)
        .join('');
    });
    expect(await pageWidth(page)).toBeLessThanOrEqual(0);
    expect(await spilledWords(page, '.pb-m')).toEqual([]);
  });
}

test('the figures of a case study stay in two columns at the usual spacing', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/projects/sample-full', { waitUntil: 'networkidle' });
  const lefts = await page
    .locator('.pb-m > div')
    .evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().left)));
  expect(new Set(lefts).size).toBe(2);
});

// Second review: on a narrow phone no two words of the map touch, a year or a label, at the usual spacing or spread.
const crowded = (page: Page) =>
  page.locator('#drawn-map .rm-plot').evaluate((plot) => {
    const words = Array.from(plot.querySelectorAll('.rm-s b, .rm-y'))
      .filter((el) => getComputedStyle(el).visibility === 'visible')
      .map((el) => [el.textContent, el.getBoundingClientRect()] as const);
    return words.flatMap(([name, a], i) =>
      words
        .slice(i + 1)
        .filter(
          ([, b]) =>
            Math.max(b.left - a.right, a.left - b.right) < 2 &&
            Math.max(b.top - a.bottom, a.top - b.bottom) < 2,
        )
        .map(([other]) => `${name} / ${other}`),
    );
  });

for (const [path, vi] of [
  ['/', false],
  ['/vi', true],
] as const) {
  for (const spread of [false, true]) {
    test(`no words of the route map touch, ${path} ${spread ? 'spread' : 'as set'}`, async ({
      page,
    }) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      if (spread) await page.addStyleTag({ content: SPACING });
      for (const width of [320, 360, 390, 430]) {
        await page.setViewportSize({ width, height: 844 });
        for (const [month, today] of [
          ['12/2026', 2026 * 12 + 11],
          ['01/2027', 2027 * 12],
        ] as const) {
          await drawRoute(page, vi, today);
          expect.soft(await crowded(page), `${width} ${month}`).toEqual([]);
        }
      }
    });
  }
}

// 16f: the Vietnamese copyright line never parts a compound word or leaves a word alone.
for (const spread of [false, true]) {
  test(`the copyright line keeps its words together, ${spread ? 'spread' : 'as set'}`, async ({
    page,
  }) => {
    await page.goto('/vi/privacy', { waitUntil: 'networkidle' });
    if (spread) await page.addStyleTag({ content: SPACING });
    for (const width of [320, 360, 375, 390, 414, 430]) {
      await page.setViewportSize({ width, height: 844 });
      expect.soft(await copyrightBreaks(page), `${width}`).toEqual({ split: [], lone: [] });
    }
  });
}
