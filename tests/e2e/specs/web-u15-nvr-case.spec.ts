import { expect, test, type Page } from '@playwright/test';

// Lot 14: the layout of the figure of the camera case. The sample data has no project that shows it, so it is drawn here with
// the markup of CaseFigures.tsx (whose words and counts the unit tests hold) and its longest words.
const SPACING = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
p { margin-bottom: 2em !important; }`;

const WORDS = {
  vi: {
    before: 'Trước đây',
    pages: 'Khoảng 500 trang',
    was: 'Với khoảng thời gian dài, hệ thống mất vài phút để đọc từng trang lịch sử từ đầu ghi.',
    square: 'Mỗi ô là một trang',
    now: 'Hiện tại',
    query: '1 truy vấn + dữ liệu mới',
    is: 'Một truy vấn lấy lịch sử đã đồng bộ. Đầu ghi chỉ cung cấp các bản ghi phát sinh sau lần đồng\u00a0bộ cuối.',
    live: 'Từ đầu ghi',
    days: 'Lịch sử 30 ngày',
    newest: 'Bản ghi mới nhất',
  },
  en: {
    before: 'Before',
    pages: 'About 500 pages',
    was: 'Reports covering longer periods took several minutes to fetch from the recorder.',
    square: 'Each square is one page',
    now: 'Now',
    query: '1 query + live data',
    is: 'One query covers the synced history. The recorder supplies only the records added since the last sync.',
    live: 'Live from NVR',
    days: '30 days of history',
    newest: 'Newest records',
  },
};

async function draw(page: Page, lang: 'en' | 'vi' = 'vi'): Promise<void> {
  await page.evaluate((w) => {
    const card = (cls: string, k: string, v: string, p: string, figure: string) =>
      `<div class="nv-card ${cls}"><p class="nv-k">${k}</p><p class="nv-v">${v}</p><p class="nv-p">${p}</p>${figure}</div>`;
    const grid = `<div class="nv-fig"><p class="nv-cap">${w.square}</p><svg class="nv-grid" viewBox="0 0 497 97" aria-hidden="true"><pattern id="nv-page" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="7" height="7" rx="1" fill="currentColor"/></pattern><rect width="100%" height="100%" fill="url(#nv-page)"/></svg></div>`;
    const sources = `<div class="nv-fig nv-sources"><p class="nv-cap">PostgreSQL</p><p class="nv-cap new">${w.live}</p><div class="nv-days">${'<i></i>'.repeat(30)}</div><div class="new"><svg class="nv-signal" viewBox="0 0 150 43" preserveAspectRatio="xMinYMid meet"><path d="M0 22H145" stroke="currentColor"/></svg></div><p class="nv-note">${w.days}</p><p class="nv-note new">${w.newest}</p></div>`;
    const section = document.createElement('section');
    section.className = 'd-sec wk-sec';
    section.innerHTML = `<div class="wrap"><div class="wk"><div class="dg pages nv rv in" id="drawn-nvr">${card(
      '',
      w.before,
      w.pages,
      w.was,
      grid,
    )}${card('now dk', w.now, w.query, w.is, sources)}</div></div></div>`;
    // In the body, not in main: React may draw main again after the page went quiet, and the figure with it.
    document.body.append(section);
  }, WORDS[lang]);
}

const measure = (page: Page) =>
  page.locator('#drawn-nvr').evaluate((figure) => {
    const [was, now] = Array.from(figure.children, (card) => card.getBoundingClientRect());
    const words = Array.from(figure.querySelectorAll('p'));
    const spilled = words
      .filter((p) => {
        const card = p.closest('.nv-card')!.getBoundingClientRect();
        const own = p.getBoundingClientRect();
        return p.scrollWidth > p.clientWidth || own.right > card.right || own.left < card.left;
      })
      .map((p) => p.textContent);
    const days = Array.from(figure.querySelectorAll('.nv-days i'), (i) =>
      i.getBoundingClientRect(),
    );
    const feet = Array.from(figure.querySelectorAll('.nv-card'), (card) =>
      Math.round(
        card.getBoundingClientRect().bottom - card.lastElementChild!.getBoundingClientRect().bottom,
      ),
    );
    return {
      scroll: document.documentElement.scrollWidth - window.innerWidth,
      sideBySide: now!.left >= was!.right,
      stacked: now!.top >= was!.bottom,
      heights: Math.round(Math.abs(was!.height - now!.height)),
      feet,
      thinnestDay: Math.min(...days.map((day) => day.width)),
      spilled,
    };
  });

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`the figure of the camera case at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/vi', { waitUntil: 'networkidle' });
    await draw(page);
    const found = await measure(page);

    expect(found.scroll).toBeLessThanOrEqual(0);
    expect(found.spilled).toEqual([]);
    expect(found.thinnestDay, 'every day can be told apart').toBeGreaterThanOrEqual(1.5);
    // Two columns from 52rem (832 px); the two cards are then as tall as each other, their pictures at the foot.
    expect(found.sideBySide).toBe(width >= 832);
    expect(found.stacked).toBe(width < 832);
    if (width >= 832) {
      expect(found.heights).toBeLessThanOrEqual(1);
      expect(Math.abs(found.feet[0]! - found.feet[1]!)).toBeLessThanOrEqual(1);
    }

    if (width === 320) {
      await page.addStyleTag({ content: SPACING });
      const spread = await measure(page);
      expect(spread.scroll, 'with wider text spacing').toBeLessThanOrEqual(0);
      expect(spread.spilled, 'with wider text spacing').toEqual([]);
    }
  });
}

// The type of the figure (review of the Vietnamese): the numbers stay near the size of the headline of the case, one weight
// lighter than bold, the text reads at 16 px with open lines, and no line of it is left with one word.
for (const [width, smallest, largest] of [
  [320, 30, 34],
  [390, 30, 34],
  [768, 36, 40],
  [1024, 36, 40],
  [1440, 40, 44],
] as const) {
  test(`the type of the figure of the camera case at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/vi', { waitUntil: 'networkidle' });
    await draw(page);
    const type = await page.locator('#drawn-nvr').evaluate((figure) => {
      const style = (selector: string) => getComputedStyle(figure.querySelector(selector)!);
      const lastLine = (p: Element) => {
        const range = document.createRange();
        const node = p.firstChild!;
        const tops = Array.from(node.textContent!.matchAll(/\S+/g), (word) => {
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          return Math.round(range.getBoundingClientRect().top);
        });
        return tops.filter((top) => top === Math.max(...tops)).length;
      };
      const metric = style('.nv-v');
      const text = style('.nv-p');
      return {
        metric: parseFloat(metric.fontSize),
        weight: metric.fontWeight,
        lead: parseFloat(metric.lineHeight) / parseFloat(metric.fontSize),
        text: parseFloat(text.fontSize),
        textLead: parseFloat(text.lineHeight) / parseFloat(text.fontSize),
        caption: parseFloat(style('.nv-cap').fontSize),
        lastLines: Array.from(figure.querySelectorAll('.nv-p'), lastLine),
      };
    });

    expect(type.metric).toBeGreaterThanOrEqual(smallest);
    expect(type.metric).toBeLessThanOrEqual(largest);
    expect(type.weight).toBe('600');
    expect(type.lead).toBeGreaterThanOrEqual(1.15);
    expect(type.lead).toBeLessThanOrEqual(1.25);
    expect(type.text).toBe(16);
    expect(type.textLead).toBeGreaterThanOrEqual(1.55);
    expect(type.textLead).toBeLessThanOrEqual(1.65);
    expect(type.caption).toBe(14);
    for (const words of type.lastLines) expect(words).toBeGreaterThanOrEqual(2);
  });
}

// Second review of the figure: no line of it is left with one word, the card of today is the navy of the site on both themes,
// and the 500 squares do not grow past their size of the desktop when the cards stack.
const WIDTHS = [320, 360, 390, 430, 768, 820, 1024, 1280, 1440, 1920];

const loneWords = (page: Page) =>
  page.locator('#drawn-nvr').evaluate((figure) =>
    Array.from(figure.querySelectorAll('.nv-v, .nv-p, .nv-cap, .nv-note')).flatMap((p) => {
      const range = document.createRange();
      const node = p.firstChild!;
      const tops = Array.from(node.textContent!.matchAll(/[^ ]+/g), (word) => {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        return Math.round(range.getBoundingClientRect().top);
      });
      const last = tops.filter((top) => top === Math.max(...tops)).length;
      return tops.length > 1 && last < 2 ? [p.textContent] : [];
    }),
  );

for (const lang of ['en', 'vi'] as const) {
  test(`no line of the figure of the camera case is left with one word, ${lang}`, async ({
    page,
  }) => {
    await page.goto(lang === 'vi' ? '/vi' : '/', { waitUntil: 'networkidle' });
    await draw(page, lang);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      expect.soft(await loneWords(page), `${width}`).toEqual([]);
      const grid = await page
        .locator('#drawn-nvr .nv-grid')
        .evaluate((svg) => svg.getBoundingClientRect().height);
      expect.soft(grid, `height of the squares at ${width}`).toBeLessThanOrEqual(96);
    }
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the card of today is navy on the ${colorScheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/', { waitUntil: 'networkidle' });
    await draw(page, 'en');
    await expect(page.locator('#drawn-nvr .nv-card.now')).toHaveCSS(
      'background-color',
      'rgb(30, 42, 51)',
    );
  });
}
