import type { Page } from '@playwright/test';

// The figure of the camera case with the markup of CaseFigures.tsx: the sample data has no project that shows it.

export const WORDS = {
  vi: {
    before: 'Trước đây',
    pages: 'Khoảng 500 trang',
    was: 'Khi lập báo cáo cho nhiều ngày, hệ thống phải đọc từng trang dữ liệu từ đầu ghi, mất đến vài phút.',
    square: 'Mỗi ô là một trang',
    now: 'Hiện tại',
    query: '1 truy vấn + dữ liệu mới',
    is: 'Chỉ cần một truy vấn để lấy lịch sử đã đồng bộ, rồi đọc thêm từ đầu ghi các bản ghi phát sinh sau lần đồng\u00a0bộ cuối.',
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

export async function draw(page: Page, lang: 'en' | 'vi' = 'vi'): Promise<void> {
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
