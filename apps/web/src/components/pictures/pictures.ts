// Ports of `sysPic` and `cabinetArt` of the prototype v7: the pictures a system shows when it has no photo. Text in `tr(en, vi)`.
// The drawings are written here as in the prototype (same numbers); the class names are the ones of site-v7.css.
import type { Locale } from '@/lib/config';

const KINDS = ['nvr', 'qc', 'factory', 'portfolio', 'curricula', 'nhg', 'cabinet'];

function lang(locale: Locale) {
  return (en: string, vi: string) => (locale === 'en' ? en : vi);
}

const LC_T = [
  '<rect x="14" y="26" width="26" height="12" rx="4"/><rect x="40" y="30" width="30" height="4"/>',
  '<rect x="14" y="29" width="46" height="6" rx="2"/><rect x="55" y="19" width="13" height="26" rx="2"/>',
  '<path class="ln" stroke-width="7" d="M22 32H56"/><circle cx="60" cy="32" r="11"/><path class="ho" d="M60 28h12v8H60z"/><circle cx="20" cy="32" r="8.5"/><circle class="ho" cx="20" cy="32" r="4"/>',
  '<circle cx="21" cy="32" r="10"/><circle cx="44" cy="32" r="8.5"/><circle cx="64" cy="32" r="7"/><circle class="ho" cx="21" cy="32" r="5"/><circle class="ho" cx="44" cy="32" r="4"/><circle class="ho" cx="64" cy="32" r="3"/>',
  '<path class="ln" stroke-width="6" d="M18 42H58V20"/>',
  '<path class="ln" stroke-width="6" d="M16 23L50 34M16 43L50 32"/><ellipse cx="60" cy="33" rx="12" ry="7"/>',
];

export function sysPicSvg(rawKind: string, locale: Locale): string {
  // The kind comes from the admin: only the names of the drawings below are taken.
  const kind = KINDS.includes(rawKind) ? rawKind : '';
  const tr = lang(locale);
  const n = (x: number, y: number, w: number, h: number, s: string, on?: number | boolean) =>
    `<g transform="translate(${x} ${y})"${on ? ' class="hot"' : ''}><rect width="${w}" height="${h}" rx="2"/><text x="${w / 2}" y="${h / 2 + 5}" text-anchor="middle">${s}</text></g>`;
  const ln = (d: string) => `<path class="ln" d="${d}"/>`,
    many = (c: number, f: (i: number) => string) =>
      Array.from({ length: c }, (_, i) => f(i)).join('');
  const cell = (i: number, inner: string, on?: boolean) =>
    `<g transform="translate(${8 + (i % 8) * 38} ${8 + Math.floor(i / 8) * 42})"${on ? ' class="hot"' : ''}>${inner}</g>`;
  const pics: Record<string, () => string> = {
    nvr: () =>
      many(32, (i) =>
        cell(
          i,
          '<rect width="34" height="36" rx="2"/><circle cx="17" cy="15" r="5"/><path d="M7 32c0-7 4-10 10-10s10 3 10 10"/>',
          i === 13,
        ),
      ),
    qc: () =>
      many(32, (i) =>
        cell(
          i,
          '<rect width="34" height="25" rx="2"/><path d="M14 25h6v5h5v3H9v-3h5z"/>',
          i === 13,
        ),
      ),
    factory: () =>
      ln('M78 50H98V128H78M98 89H118M198 89H238M238 33H218V145H238') +
      n(8, 32, 70, 36, tr('Customer', 'Khách')) +
      n(8, 110, 70, 36, tr('Screen', 'Nhập đơn')) +
      n(118, 57, 80, 64, 'ERP', 1) +
      n(238, 15, 70, 36, 'Camera') +
      n(238, 71, 70, 36, 'MES') +
      n(238, 127, 70, 36, 'WMS'),
    portfolio: () =>
      ln('M78 50H98V128H78M98 89H118M198 89H224') +
      n(8, 32, 70, 36, 'Next.js') +
      n(8, 110, 70, 36, 'Admin') +
      n(118, 57, 80, 64, '.NET API', 1) +
      n(224, 71, 84, 36, 'PostgreSQL'),
    curricula: () =>
      ln('M78 33H98V145H78M78 89H118M198 89H238M238 33H218V145H238') +
      n(118, 57, 80, 64, 'Curricula', 1) +
      many(6, (i) =>
        n(i < 3 ? 8 : 238, 15 + (i % 3) * 56, 70, 36, ['SG', 'JP', 'VN', 'AU', 'US', 'UK'][i]),
      ),
    nhg: () =>
      ln('M106 89H210M198 79l12 10-12 10') +
      [0, 1]
        .map(
          (s) =>
            `<text x="${s ? 263 : 53}" y="20" text-anchor="middle">${s ? tr('New LMS', 'LMS mới') : tr('Old system', 'Hệ cũ')}</text>` +
            many(
              6,
              (i) =>
                `<g transform="translate(${s ? 220 : 10} ${32 + i * 23})"${s && i < 4 ? ' class="hot"' : ''}><rect width="86" height="17" rx="2"/></g>`,
            ),
        )
        .join(''),
    cabinet: () =>
      many(
        4,
        (c) =>
          `<rect x="${8 + c * 77}" y="14" width="69" height="150" rx="2"/>` +
          many(
            8,
            (i) =>
              `<g transform="translate(${14 + c * 77 + (i % 2) * 30} ${22 + Math.floor(i / 2) * 34})"${c === 1 && i === 2 ? ' class="hot"' : ''}><rect width="27" height="30" rx="2"/></g>`,
          ),
      ),
  };
  return `<svg class="pj-svg art-f" data-kind="${kind}" viewBox="0 0 316 178" aria-hidden="true">${pics[kind] ? pics[kind]() : ''}</svg>`;
}

export function cabinetSvg(locale: Locale): string {
  const tr = lang(locale);
  const door = (n: number) => {
    const x = 18 + (n % 2) * 92,
      y = 76 + Math.floor(n / 2) * 74;
    return `<g class="d${n + 1}" transform="translate(${x} ${y})"><rect class="lc-cav" width="84" height="66" rx="3"/><g class="lc-tool lc-t" transform="translate(3.8 5) scale(0.72)">${LC_T[n]}</g>${n === 2 ? '<path class="lc-gone" d="M20 25h26a8 8 0 1 1 0 6h-26a6.500 6.500 0 1 1 0-6z"/>' : ''}
      <g class="lc-door"><path class="lc-d" fill-rule="evenodd" d="M3 0H81q3 0 3 3V63q0 3 -3 3H3q-3 0 -3 -3V3q0 -3 3 -3zM8 9V46H60V9z"/><rect class="lc-gl" x="8" y="9" width="52" height="37"/><path class="lc-sh" d="M30 9H46L26 46H10z"/><rect class="lc-gle" x="8" y="9" width="52" height="37"/>
      <path class="lc-vent" d="M9 52H34M9 56H34M9 60H34"/><text class="lc-no" x="60" y="60" text-anchor="end">0${n + 1}</text><rect class="lc-hs" x="70" y="22" width="7" height="28" rx="2"/><rect class="lc-hd" x="68.500" y="20" width="6.500" height="28" rx="2"/><circle class="lc-led" cx="72" cy="10" r="3"/></g></g>`;
  };
  const tx = [
    tr('READY', 'SẴN SÀNG'),
    tr('CARD 0007', 'THẺ 0007'),
    tr('CHECKING', 'ĐANG KIỂM'),
    tr('DOOR 03 OPEN', 'MỞ CỬA 03'),
    tr('LOAN SAVED', 'ĐÃ GHI'),
  ];
  return `<svg viewBox="0 0 212 318"><defs><linearGradient id="lc-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9d1d7"/><stop offset="0.5" stop-color="#b3bdc5"/><stop offset="1" stop-color="#8f9ba4"/></linearGradient></defs>
    <rect class="lc-foot" x="22" y="304" width="26" height="11" rx="2"/><rect class="lc-foot" x="164" y="304" width="26" height="11" rx="2"/><rect x="6" y="4" width="200" height="302" rx="6" fill="url(#lc-steel)"/><path class="lc-edge" d="M12 5.500H200"/>
    <rect class="lc-head" x="18" y="14" width="176" height="52" rx="3"/><rect class="lc-lcd" x="25" y="22" width="106" height="36" rx="2"/>${tx.map((s, i) => `<text class="lc-tx t${i}" x="33" y="44">${s}</text>`).join('')}
    <rect class="lc-rd" x="139" y="22" width="48" height="36" rx="3"/><path class="lc-wave" d="M156 35q5 5 0 10M162 31q9 9 0 18M168 27q13 13 0 26"/>${[0, 1, 2, 3, 4, 5].map(door).join('')}
    <g class="lc-card"><g transform="rotate(-9 172 56)"><rect x="154" y="42" width="38" height="26" rx="3"/><path d="M160 50h9M160 60h22"/></g></g></svg>`;
}
