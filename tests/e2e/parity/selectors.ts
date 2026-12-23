// Bảng ghép: khóa parity -> phần tử trong prototype. Bản local phải gắn data-parity="<khóa>" lên phần tử tương ứng.
// Không đổi selector của prototype. Thêm khóa mới thì thêm vào cả hai phía.
export type Side = 'prototype' | 'local';
export const ROOT = { prototype: '#app', local: '@app' } as const;

export const ROUTES: Record<string, { proto: string; local: (lang: 'en' | 'vi') => string; keys: string[] }> = {
  home: { proto: '#/', local: (l) => `/${l}`, keys: ['header', 'footer', 'hero', 'hero-title', 'hero-lead', 'hero-cta', 'toolwall', 'hero-run', 'proof', 'work', 'case-1', 'case-2', 'case-3', 'also-built', 'exp', 'route-map', 'roles', 'skills', 'off-duty', 'end'] },
  projects: { proto: '#/projects', local: (l) => `/${l}/projects`, keys: ['header', 'footer', 'page-head', 'featured', 'all-title', 'filters', 'list', 'count'] },
  cv: { proto: '#/cv', local: (l) => `/${l}/cv`, keys: ['header', 'footer', 'cv-head', 'cv-sheet', 'cv-cta'] },
  contact: { proto: '#/contact', local: (l) => `/${l}/contact`, keys: ['header', 'footer', 'page-head', 'slip', 'contact-side'] },
  privacy: { proto: '#/privacy', local: (l) => `/${l}/privacy`, keys: ['header', 'footer', 'prose'] },
  notfound: { proto: '#/khong-co-trang-nay', local: (l) => `/${l}/khong-co-trang-nay`, keys: ['header', 'footer', 'not-found'] },
};
export const PROJECT_SLUGS = ['portfolio-platform', 'factory-order-integration-server', 'nvr-camera-alert-platform', 'pc-quality-check-platform', 'smart-cabinet', 'nhg-learning-management-cluster', 'curricula-corporate-learning'];
for (const s of PROJECT_SLUGS) ROUTES['project-' + s] = { proto: '#/projects/' + s, local: (l) => `/${l}/projects/${s}`, keys: ['header', 'footer', 'banner', 'metrics', 'chips', 'toc', 'sec-problem', 'sec-flow', 'sec-decisions', 'sec-did', 'sec-results', 'pager'] };

export const PROTO: Record<string, string> = {
  header: 'header.hdr', footer: '#foot', 'mobile-tabs': '#tabs',
  hero: 'section.hz', 'hero-title': '.hz-h', 'hero-lead': '.hz-p', 'hero-cta': '.hz-t .d-cta', toolwall: '.hz-b', 'hero-run': '.hz-run',
  proof: 'section.pf', work: '#s-work', 'case-1': '#s-work article.wk:nth-of-type(1)', 'case-2': '#s-work article.wk:nth-of-type(2)', 'case-3': '#s-work article.wk:nth-of-type(3)',
  'also-built': '#s-work .w-more', exp: '#s-exp', 'route-map': '#s-exp figure.rm', roles: '#s-exp .d-roles', skills: '#s-skills', 'off-duty': '#s-off', end: '#s-borrow',
  'page-head': '#app .head', featured: '.pj-feat', 'all-title': '.pj-all', filters: '#filters', list: '#plist', count: '#pcount',
  banner: '.pb', metrics: '.pb-m', chips: '.pb .chips', toc: '.toc', 'sec-problem': '#sec-problem', 'sec-flow': '#sec-flow, #sec-loan', 'sec-decisions': '#sec-decisions', 'sec-did': '#sec-did', 'sec-results': '#sec-results', pager: '.doc .pn',
  'cv-head': '.cvbar', 'cv-sheet': '.sheetcv', 'cv-cta': '#app .wrap > .cta',
  slip: '#slip', 'contact-side': '.ct-side', prose: '.prose', 'not-found': '.nf',
  // điều khiển
  'theme-toggle': '#b-theme', 'lang-toggle': '#b-lang',
  'flow-stage': '.flow-stage, #loan-cab', 'flow-caption': '.flow-cap, .loan-cap', 'flow-next': '#flow-next, #loan-next', 'flow-prev': '#flow-prev', 'flow-play': '#flow-play', 'flow-hold': '#flow-hold', 'flow-log': '#log',
  'palette-button': '#b-cmd', 'palette-backdrop': '#pal', palette: '#pal .pal-box', 'palette-input': '#pal-in', 'palette-list': '#pal-list', 'palette-hint': '#pal .hint',
    'wall-borrow': '#w-borrow', 'wall-return': '#w-return', 'wall-caption': '.hz-cap',
};
export const sel = (side: Side, key: string) => (side === 'prototype' ? PROTO[key] : '@' + key);
export const css = (side: Side, key: string) => (side === 'prototype' ? PROTO[key] : `[data-parity="${key}"]`);
