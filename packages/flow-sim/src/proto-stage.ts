/* eslint-disable */
// @ts-nocheck
/*
 * The simulations of the case studies, ported from the prototype (docs/public-site-redesign/v2/prototype.html, "every project
 * page: its own simulation") with the drawing and the timing left exactly as they are: the pages were built to match the
 * prototype (U15), so the markup of the pictures, the order of the steps and the packets stay the
 * same. What changed: the scenario now comes from the API (see `scenario.ts`) instead of a table in the file, and the language
 * and the motion preference are set by the caller. Texts of a scenario are only ever written with `textContent`; the markup here
 * is built from this file alone.
 * `initFlow` and `initLoan` return the function that stops everything they started; the caller runs it when the page is left.
 */
let lang = 'en';
let reduce = false;
let FLOWS = {};
let LOAN = [];
const I = {
  en: {
    pBack: 'Back',
    pNext: 'Next step',
    pStep: 'Step',
    queued: 'queued',
    xLog: 'Message log',
    xShowLog: 'Show the technical log',
    xIllus: 'illustration, example IDs',
  },
  vi: {
    pBack: 'Lùi',
    pNext: 'Bước tiếp',
    pStep: 'Bước',
    queued: 'đang chờ',
    xLog: 'Nhật ký sự kiện',
    xShowLog: 'Xem log kỹ thuật',
    xIllus: 'minh họa, mã là ví dụ',
  },
};
const t = (k) => I[lang][k];
// The words of a scenario are typed in the admin: they never enter the markup as HTML.
const esc = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const tr = (en, vi) => (lang === 'en' ? en : vi);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function configure(options) {
  lang = options.lang;
  reduce = options.reduce;
  FLOWS = options.flows ?? {};
  LOAN = options.loan ?? [];
}

const FI = {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  web: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>',
  server:
    '<rect x="4" y="3" width="16" height="7" rx="1.5"/><rect x="4" y="14" width="16" height="7" rx="1.5"/><path d="M8 6.5h.01M8 17.5h.01"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
};
const sic = (k, x, y, s = 1) =>
  `<g class="sg-ic" transform="translate(${x - 12 * s} ${y - 12 * s}) scale(${s})"><g fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${FI[k]}</g></g>`;
const box = (x, y, w, h, on, label, k) =>
  `<g data-on="${on}"><rect class="sg-box" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="6"/>${k ? sic(k, x, y) : ''}</g>${label ? `<text class="sg-t" x="${x}" y="${y + h / 2 + 18}" text-anchor="middle">${label}</text>` : ''}`;
const cyl = (x, y, on, label) =>
  `<g data-on="${on}" class="sg-db"><path class="sg-box" d="M${x - 24} ${y - 20}v40c0 5 10.7 9 24 9s24-4 24-9v-40"/><ellipse class="sg-box" cx="${x}" cy="${y - 20}" rx="24" ry="8"/></g><text class="sg-t" x="${x}" y="${y + 50}" text-anchor="middle">${label}</text>`;
const SVG = (cls, inner, label) =>
  `<svg class="stg ${cls}" viewBox="0 0 640 250" role="img" aria-label="${label}">${inner}</svg>`;
/* A space between two lines of one text, so it is not read as one word; with no size, so neither line moves. */
const GAP = '<tspan font-size="0"> </tspan>';

/* ---------- systems renderer: named boxes, lines between them, one drawing for wide screens and one for phones ---------- */
Object.assign(FI, {
  cam: '<rect x="2.5" y="7" width="13" height="10" rx="2"/><path d="M15.5 11l6-3.5v9l-6-3.5"/>',
  box: '<path d="M4 7.5l8-4 8 4v9l-8 4-8-4z"/><path d="M4 7.5l8 4 8-4M12 11.5v9"/>',
  book: '<path d="M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14"/>',
  call: '<rect x="3" y="6" width="12" height="12" rx="2.5"/><path d="M15 11l6-3.5v9L15 13"/>',
  push: '<circle cx="12" cy="12" r="2"/><path d="M8 8a5.6 5.6 0 0 0 0 8M16 8a5.6 5.6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
});
/* a line through points, with soft corners */
const gPath = (p, r = 9) =>
  p
    .map(([x, y], i) => {
      if (!i) return `M${x} ${y}`;
      if (i === p.length - 1) return `L${x} ${y}`;
      const toward = ([a, b]) => {
        const d = Math.hypot(a - x, b - y),
          k = Math.min(r, d / 2) / d;
        return [x + (a - x) * k, y + (b - y) * k];
      };
      const a = toward(p[i - 1]),
        b = toward(p[i + 1]);
      return `L${a[0]} ${a[1]}Q${x} ${y} ${b[0]} ${b[1]}`;
    })
    .join('');
const gTip = ([x0, y0], [x, y]) => {
  const d = Math.hypot(x - x0, y - y0),
    u = (x - x0) / d,
    v = (y - y0) / d;
  return `M${x} ${y}L${x - 11 * u - 6 * v} ${y - 11 * v + 6 * u}L${x - 11 * u + 6 * v} ${y - 11 * v - 6 * u}Z`;
};
/* a box: icon beside the words, or above them (v) when there is little width */
/* tight: the icon and the words move towards the edge, for the longest words in a box of the phone picture */
const gBox = (h, id, [x, y, w, ht, v, tight], ic, ti, su = '', o = '') => {
  const L = x - w / 2,
    T = y - ht / 2,
    [a, b, c] = ht < 78 ? [19, 43, 59] : [22, 52, 69];
  return `<g class="g-n" data-id="${id}" data-on="${h.on(id)}"><rect class="bg" x="${L}" y="${T}" width="${w}" height="${ht}" rx="6"/>${
    v
      ? `${ic ? sic(ic, x, T + a, 0.95) : o}<text class="ti" x="${x}" y="${T + b}" text-anchor="middle">${ti}</text>${su ? `<text class="su" x="${x}" y="${T + c}" text-anchor="middle">${su}</text>` : ''}`
      : `${sic(ic, L + (tight ? 22 : 27), y, tight ? 1 : 1.1)}<text class="ti" x="${L + (tight ? 42 : 52)}" y="${su ? y - 3 : y + 5}">${ti}</text>${su ? `<text class="su" x="${L + (tight ? 42 : 52)}" y="${y + 15}">${su}</text>` : ''}`
  }</g>`;
};
const gTxt = (c, x, y, s, a = 'start') =>
  `<text class="${c}" x="${x}" y="${y}" text-anchor="${a}">${s}</text>`;
/* one row of the order record: an empty ring until the step is reached, then a tick */
/* no: the words for a step that was refused; a cross takes the place of the tick */
const gRow = (x, y, s, from, no) =>
  `<circle class="wk" cx="${x + 8}" cy="${y - 5}" r="8"/><g class="wd1${no ? ' yes' : ''}" data-from="${from}"><circle cx="${x + 8}" cy="${y - 5}" r="9"/><path d="M${x + 4} ${y - 5}l3 3 5.5-6"/></g>${no ? `<g class="wx"><circle cx="${x + 8}" cy="${y - 5}" r="9"/><path d="M${x + 4.5} ${y - 8.5}l7 7m0 -7l-7 7"/></g><text class="ws no" x="${x + 26}" y="${y}">${no}</text>` : ''}<text class="ws${no ? ' yes' : ''}" x="${x + 26}" y="${y}">${s}</text>`;

/* the shop floor under the ERP picture. k: scale of the figures, x: where each thing stands, g: ground line */
/* lab2: a second line of names, for the humanoid on the phone where the five names do not fit side by side */
function gFloor(h, { x0, w, y, ht, g, lab, lab2 = lab, k, x }) {
  const at = (px, py, s, inner, extra = '') =>
    `<g transform="translate(${px} ${py}) scale(${s})"${extra}>${inner}</g>`;
  const mv = (list, inner, cls = '') =>
    `<g class="g-mv ${cls}" data-mv="${list.map((p) => p.map((n) => Math.round(n * 10) / 10).join(',')).join(' ')}">${inner}</g>`;
  const L = [
    [x.rack, tr('Warehouse', 'Kho')],
    [x.machL ?? x.mach, tr('Production', 'Sản xuất')],
    [x.amrL, 'AMR'],
    [x.humL, 'Humanoid', lab2],
    [x.cusL ?? x.cus, tr('Customer', 'Khách')],
  ];
  const box = [
    [x.rack + 16 * k, g - 57 * k],
    [x.mach, g - 22 * k],
    [x.out, g - 22 * k],
    [x.amr[1], g - 35 * k],
    [x.hand, g - 47 * k],
  ];
  const amr = `<rect class="fl-s" x="-36" y="-21" width="72" height="15" rx="5"/><circle class="fl-h" cx="-20" cy="-6" r="6"/><circle class="fl-h" cx="20" cy="-6" r="6"/><rect class="fl-c" x="25" y="-17" width="7" height="5" rx="1.5"/>`;
  const hum = `<rect class="fl-h" x="-11" y="-34" width="8" height="34" rx="3"/><rect class="fl-h" x="3" y="-34" width="8" height="34" rx="3"/><rect class="fl-s" x="-13" y="-65" width="26" height="34" rx="6"/><rect class="fl-s" x="-10" y="-86" width="20" height="18" rx="6"/><rect class="fl-c" x="-6" y="-80" width="12" height="5" rx="2.5"/><rect class="fl-h" x="-20" y="-62" width="6" height="27" rx="3"/><g data-to="6"><rect class="fl-h" x="14" y="-62" width="6" height="27" rx="3"/></g><g data-from="7"><rect class="fl-h" x="11" y="-54" width="25" height="6" rx="3"/></g>`;
  const cus = `<path class="fl-s" d="M-13 0V-50q0-12 13-12t13 12V0h-9v-28h-8V0z"/><circle class="fl-s" cx="0" cy="-75" r="10"/><g data-from="7"><rect class="fl-s" x="-32" y="-52" width="22" height="6" rx="3"/></g>`;
  return `<g data-on="${h.on('floor')}"><rect class="fl-bg" x="${x0}" y="${y}" width="${w}" height="${ht}" rx="6"/>
      <path class="fl-cone" data-on="${h.on('eye')}" d="M${x.eye} ${y + 16}L${x.cus - 40 * k} ${g}H${Math.min(x.cus + 40 * k, x0 + w - 6)}Z"/>
      <path class="fl-g" d="M${x0 + 14} ${g}H${x0 + w - 14}"/><path class="fl-b" d="M${x.belt[0]} ${g - 4}H${x.belt[1]}"/><path class="fl-b2" d="M${x.belt[0]} ${g - 4}H${x.belt[1]}"/>
      ${at(x.rack, g, k, `<path class="fl-ln" d="M-44 0V-78M44 0V-78M-46 -6H46M-46 -42H46"/><g class="fl-goods"><rect class="fl-h" x="-36" y="-31" width="22" height="23" rx="2"/><rect class="fl-s" x="-9" y="-28" width="20" height="20" rx="2"/><rect class="fl-h" x="16" y="-31" width="20" height="23" rx="2"/><rect class="fl-s" x="-35" y="-67" width="25" height="23" rx="2"/></g>`)}
      ${at(x.mach, g, k, `<rect class="fl-h" x="-43" y="-62" width="9" height="62" rx="2"/><rect class="fl-h" x="34" y="-62" width="9" height="62" rx="2"/><rect class="fl-s" x="-47" y="-90" width="94" height="32" rx="6"/><rect class="fl-h" x="-6" y="-58" width="12" height="13" rx="2"/><g transform="translate(-26 -74)"><g class="fl-gear"><circle class="fl-k" r="10"/><path d="M-10 0H10M0 -10V10M-7 -7L7 7M7 -7L-7 7" fill="none" stroke="#cfd6dc" stroke-width="2"/><circle r="3.5" class="fl-c"/></g></g><rect class="fl-k" x="-6" y="-80" width="42" height="12" rx="3"/><g data-from="3" data-to="3"><rect class="fl-c" x="-3" y="-77" width="36" height="6" rx="2"/></g>`)}
      ${mv(
        [0, 0, 0, 0, 0, 0, 1, 1, 1].map((i) => [x.amr[i], g]),
        `<g transform="scale(${k})">${amr}</g>`,
      )}
      ${at(x.cus, g, k, cus)}
      ${mv(
        [0, 0, 0, 0, 0, 0, 0, 1, 1].map((i) => [x.hum[i], g]),
        `<g transform="scale(${k})">${hum}</g>`,
      )}
      <g class="fl-goods">${mv(
        [0, 0, 0, 1, 2, 2, 3, 4, 4].map((i) => box[i]),
        `<g transform="scale(${k})"><rect x="-15" y="-14" width="30" height="28" rx="3"/><path d="M-15 -5H15"/><g data-from="4"><path class="rb" d="M0 -14V14M0 -14c-9 -9 -13 0 0 0c13 0 9 -9 0 0"/></g></g>`,
        'fl-box',
      )}</g>
      ${at(x.eye, y, k, '<rect class="fl-h" x="-4" y="0" width="8" height="9"/><rect class="fl-s" x="-15" y="7" width="30" height="13" rx="4"/><circle class="fl-c" cx="0" cy="20" r="4.5"/>')}
      ${L.map(([px, s, py = lab]) => gTxt('fl-t', px, py, s, 'middle')).join('')}</g>`;
}
const SCENES = {
  factory: (h) => {
    const N = {
      cust: ['server', tr('Customer ERP', 'ERP của khách'), tr('sends orders in', 'gửi đơn sang')],
      screen: [
        'web',
        tr('Our ERP screen', 'Giao diện ERP'),
        tr('orders entered here', 'nhập đơn tại đây'),
      ],
      cam: ['cam', 'Camera AI Tracking', tr('follows the customer', 'theo dõi khách hàng')],
      mes: ['gear', 'MES', tr('runs production', 'điều phối sản xuất')],
      wms: ['box', 'WMS', tr('stock and goods', 'tồn kho và hàng')],
    };
    const S = {
      ...N,
      screen: ['web', tr('Our ERP screen', 'Giao diện ERP'), tr('typed in here', 'nhập đơn ở đây')],
      cam: ['cam', 'Camera AI', 'Tracking'],
      mes: ['gear', 'MES', tr('production', 'sản xuất')],
      wms: ['box', 'WMS', tr('stock', 'tồn kho')],
    };
    const wms = (id, p, n) =>
      gBox(h, id, p, ...n).replace(
        /<text class="su"([^>]*)>.*?<\/text>/,
        (m, at) =>
          `<text class="su only-in"${at}>${n[2]}</text><text class="su only-out"${at}>${tr('out of stock', 'hết hàng')}</text>`,
      );
    const rows = [
      [tr('Stock checked', 'Đã kiểm tồn kho'), 1, tr('Not enough stock', 'Không đủ hàng')],
      [tr('Order created', 'Đã tạo đơn'), 2],
      [tr('Production done', 'Sản xuất xong'), 4],
      [tr('Gift delivered', 'Đã giao quà'), 7],
    ];
    const win = (x, y, w, ht, bar, at) =>
      `<g class="g-w" data-on="${h.on('erp')}"><rect class="bg" x="${x}" y="${y}" width="${w}" height="${ht}" rx="6"/><path class="bar" d="M${x + 1} ${y + bar}V${y + 6}q0 -5 5 -5H${x + w - 6}q5 0 5 5V${y + bar}Z"/>${gTxt('wt', x + w / 2, y + bar / 2 + 6, tr('Our ERP server', 'Server ERP của chúng tôi'), 'middle')}${rows.map(([s, f, no], i) => gRow(...at(i), s, f, no)).join('')}</g>`;
    return {
      label: tr(
        'Orders come from the customer ERP or our ERP screen. Our ERP server talks to Camera AI Tracking, MES and WMS over REST API. MES and WMS run the warehouse, production, AMR and humanoid robot until the customer has the gift.',
        'Đơn đến từ ERP của khách hoặc màn hình ERP của chúng tôi. Server ERP làm việc với Camera AI Tracking, MES và WMS qua REST API. MES và WMS điều phối kho, sản xuất, xe AMR và robot humanoid đến khi khách nhận quà.',
      ),
      wd: {
        vb: [960, 556],
        e: {
          'cust-erp': [
            [210, 118],
            [292, 118],
          ],
          'screen-erp': [
            [210, 244],
            [292, 244],
          ],
          'erp-cam': [
            [506, 70],
            [676, 70],
          ],
          'erp-mes': [
            [506, 181],
            [676, 181],
          ],
          'erp-wms': [
            [506, 292],
            [676, 292],
          ],
          'mes-wms': [
            [784, 213],
            [784, 260],
          ],
          'wms-floor': [
            [784, 324],
            [784, 384],
          ],
          'cam-eye': [
            [892, 70],
            [920, 70],
            [920, 384],
          ],
        },
        over: () => `${gBox(h, 'cust', [112, 118, 196, 64], ...N.cust)}${gBox(h, 'screen', [112, 244, 196, 64], ...N.screen)}${win(292, 34, 214, 294, 46, (i) => [314, 130 + i * 50])}${gBox(h, 'cam', [784, 70, 216, 64], ...N.cam)}${gBox(h, 'mes', [784, 181, 216, 64], ...N.mes)}${wms('wms', [784, 292, 216, 64], N.wms)}
          ${gTxt('g-l', 591, 60, tr('photo, position', 'ảnh, vị trí khách'), 'middle')}${gTxt('g-l', 591, 171, tr('order, gift, status', 'đơn, quà, trạng thái'), 'middle')}${gTxt('g-l', 591, 282, tr('stock check', 'kiểm tra tồn kho'), 'middle')}
          ${gFloor(h, { x0: 14, w: 932, y: 384, ht: 160, g: 506, lab: 530, k: 1.08, x: { rack: 120, mach: 320, belt: [186, 424], out: 404, amr: [500, 612], amrL: 540, hum: [702, 806], humL: 730, hand: 849, cus: 888, eye: 920 } })}`,
      },
      nr: {
        vb: [360, 496],
        e: {
          'cust-erp': [
            [91, 56],
            [91, 84],
          ],
          'screen-erp': [
            [269, 56],
            [269, 84],
          ],
          'erp-wms': [
            [60, 200],
            [60, 228],
          ],
          'erp-mes': [
            [180, 200],
            [180, 228],
          ],
          'erp-cam': [
            [300, 200],
            [300, 228],
          ],
          'mes-wms': [
            [131, 264],
            [109, 264],
          ],
          'wms-floor': [
            [60, 300],
            [60, 328],
          ],
          'cam-eye': [
            [326, 300],
            [326, 328],
          ],
        },
        over: () => `${gBox(h, 'cust', [91, 30, 174, 52, 0, 1], ...S.cust)}${gBox(h, 'screen', [269, 30, 174, 52, 0, 1], ...S.screen)}${win(8, 84, 344, 116, 36, (i) => [24 + (i % 2) * 168, 148 + Math.floor(i / 2) * 34])}${wms('wms', [60, 264, 98, 72, 1], S.wms)}${gBox(h, 'mes', [180, 264, 98, 72, 1], ...S.mes)}${gBox(h, 'cam', [300, 264, 98, 72, 1], ...S.cam)}
          ${gFloor(h, { x0: 4, w: 352, y: 328, ht: 164, g: 434, lab: 459, lab2: 478, k: 0.8, x: { rack: 46, mach: 132, machL: 142, belt: [92, 188], out: 182, amr: [220, 222], amrL: 214, hum: [272, 284], humL: 262, hand: 308, cus: 327, cusL: 316, eye: 326 } })}`,
      },
    };
  },
  nvr: (h) => {
    const person = (x, y, k = 1) =>
      `<g transform="translate(${x} ${y}) scale(${k})"><circle class="rc-p" cx="0" cy="-8" r="9"/><path class="rc-p" d="M-17 22c0-13 7-20 17-20s17 7 17 20z"/></g>`;
    const cases = [
      ['bad', tr('Stranger', 'Người lạ'), tr('not staff', 'không phải nhân viên')],
      ['bad', tr('Staff', 'Nhân viên'), tr('in a closed zone', 'vào khu vực cấm')],
      ['good', tr('Known person', 'Người quen'), tr('recognized', 'đã nhận ra')],
    ];
    const face = (i, x, y, k) =>
      `${person(x, y, k)}<g data-from="1" data-to="1"><rect class="rc-sc" x="${x - 23 * k}" y="${y - 24 * k}" width="${46 * k}" height="${50 * k}" rx="4"/></g><path class="rc-f ${cases[i][0]}" data-from="2" d="M${x - 23 * k} ${y - 13 * k}v${-7 * k}q0 -4 4 -4h${7 * k}M${x + 12 * k} ${y - 24 * k}h${7 * k}q4 0 4 4v${7 * k}M${x + 23 * k} ${y + 15 * k}v${7 * k}q0 4 -4 4h${-7 * k}M${x - 12 * k} ${y + 26 * k}h${-7 * k}q-4 0 -4 -4v${-7 * k}"/>`;
    const cam = (x, y, flip) =>
      `<g class="g-cam" transform="translate(${x} ${y})${flip ? ' rotate(90)' : ''}"><path d="M-22 -3h5v-9h4v24h-4v-9h-5z"/><rect x="-13" y="-10" width="28" height="19" rx="4"/><path d="M15 -5l8 -4v17l-8 -4z"/></g>`;
    const q = (x, y) =>
      [-17, -5, 7]
        .map((d) => `<rect class="q-m" x="${x + d}" y="${y - 7}" width="9" height="14" rx="2"/>`)
        .join('');
    const db = (x, y, w, ht) => {
      const L = x - w / 2,
        T = y - ht / 2,
        c = 9;
      return `<g class="g-n" data-id="db" data-on="${h.on('db')}"><path class="cy" d="M${L} ${T + c}v${ht - 2 * c}c0 5 ${w * 0.22} ${c} ${w / 2} ${c}s${w / 2} -4 ${w / 2} -${c}v-${ht - 2 * c}"/><ellipse class="cy" cx="${x}" cy="${T + c}" rx="${w / 2}" ry="${c}"/><text class="ti" x="${x}" y="${y + (ht < 78 ? 8 : 13)}" text-anchor="middle">PostgreSQL</text><text class="su db-ok" x="${x}" y="${y + (ht < 78 ? 24 : 30)}" text-anchor="middle">${tr('saved first', 'lưu trước')}</text></g><g class="db-x"><text x="${x}" y="${y + (ht < 78 ? 24 : 30)}" text-anchor="middle">${tr('down', 'đang sập')}</text><path d="M${L + w - 16} ${T - 6}l18 18m0 -18l-18 18"/></g>`;
    };
    const web = (x, y, w, ht) =>
      `<g class="g-w" data-on="${h.on('web')}"><rect class="bg" x="${x}" y="${y}" width="${w}" height="${ht}" rx="6"/><path class="bar" d="M${x + 1} ${y + 34}V${y + 6}q0 -5 5 -5H${x + w - 6}q5 0 5 5V${y + 34}Z"/>${gTxt('wt', x + 12, y + 23, tr('Browser', 'Trình duyệt'))}`;
    const bell = (x, y) =>
      `<g class="g-bell">${sic('bell', x, y, 1.15)}</g><g data-from="9" class="g-plus"><circle cx="${x + 13}" cy="${y - 11}" r="10"/><text x="${x + 13}" y="${y - 7}" text-anchor="middle">+1</text></g>`;
    const G = (p) => broken('gw', 'link', 'Gateway', p, tr(['one format'], ['một', 'định dạng'])),
      Q = (p) =>
        gBox(
          h,
          'q',
          p,
          '',
          'RabbitMQ',
          tr('queue', 'hàng đợi'),
          q(p[0], p[1] - p[3] / 2 + (p[3] < 78 ? 19 : 22)),
        ),
      /* a box of the phone picture is narrow: two lines of words under the name */
      narrow = (id, ic, name, [x, y, w, ht], words) => {
        const top = y - ht / 2;
        return `<g class="g-n" data-id="${id}" data-on="${h.on(id)}"><rect class="bg" x="${x - w / 2}" y="${top}" width="${w}" height="${ht}" rx="6"/>${sic(ic, x, top + 12, 0.8)}<text class="ti" x="${x}" y="${top + 32}" text-anchor="middle">${name}</text>${words(x, top)}</g>`;
      },
      two = (cls, x, top, a, b) =>
        `<text class="su ${cls}" x="${x}" y="${top + 45}" text-anchor="middle"><tspan x="${x}">${a}</tspan>${GAP}<tspan x="${x}" dy="15">${b}</tspan></text>`,
      /* a box whose words are too long for one line of the phone picture when they are spread */
      broken = (id, ic, name, p, [a, b]) =>
        p[2] < 100 && b
          ? narrow(id, ic, name, p, (x, top) => two('', x, top, a, b))
          : gBox(h, id, p, ic, name, a),
      narrowPR = (p) =>
        narrow(
          'p',
          'server',
          'Processor',
          p,
          (x, top) =>
            two('yes', x, top, tr('duplicates', 'bỏ sự kiện'), tr('dropped', 'trùng')) +
            two('no', x, top, tr('cannot', 'không'), tr('save', 'lưu được')),
        ),
      PR = (p) =>
        p[2] < 100
          ? narrowPR(p)
          : gBox(h, 'p', p, 'server', 'Processor', tr('no duplicates', 'bỏ sự kiện trùng')).replace(
              /<text class="su"([^>]*)>(.*?)<\/text>/,
              (m, a, s) =>
                `<text class="su yes"${a}>${s}</text><text class="su no"${a}>${tr('cannot save', 'không lưu được')}</text>`,
            ),
      SR = (p) => broken('s', 'push', 'SignalR', p, tr(['live push'], ['đẩy', 'trực tiếp']));
    const ys = [116, 226, 336];
    return {
      label: tr(
        'Three cameras feed the recorder. Our camera server subscribes to the recorder, receives events for strangers, staff in the wrong zone and known people, then runs them through the gateway, queue, processor, database and SignalR to the browser.',
        'Ba camera đưa hình về đầu ghi. Camera server đăng ký nghe đầu ghi, nhận sự kiện người lạ, nhân viên sai khu vực và người quen, rồi chuyển qua gateway, hàng đợi, processor, database và SignalR tới trình duyệt.',
      ),
      wd: {
        vb: [14, 0, 1030, 420],
        e: {
          c1: [
            [74, 116],
            [112, 116],
          ],
          c2: [
            [74, 226],
            [112, 226],
          ],
          c3: [
            [74, 336],
            [112, 336],
          ],
          sub: [
            [444, 132],
            [336, 132],
          ],
          evt: [
            [336, 176],
            [444, 176],
          ],
          'gw-q': [
            [554, 154],
            [598, 154],
          ],
          'q-p': [
            [708, 154],
            [752, 154],
          ],
          'p-db': [
            [784, 197],
            [784, 236],
            [653, 236],
            [653, 268],
          ],
          'p-s': [
            [828, 197],
            [828, 268],
          ],
          's-web': [
            [862, 311],
            [906, 311],
          ],
        },
        under: () =>
          `<rect class="g-grp" x="418" y="22" width="462" height="376" rx="6"/>${gTxt('g-h', 438, 50, tr('Our camera server', 'Camera server của chúng tôi'))}`,
        over: () => `<g data-on="${h.on('rec')}"><rect class="rc-bg" x="112" y="22" width="224" height="376" rx="6"/></g>${gTxt('rc-t', 128, 50, tr('Recorder (NVR)', 'Đầu ghi (NVR)'))}
          ${ys.map((y, i) => `<g data-on="${h.on('cams')}">${cam(44, y)}</g>${gTxt('g-l', 46, y + 32, 'Cam ' + ['03', '14', '21'][i], 'middle')}<rect class="rc-tile" x="124" y="${y - 47}" width="200" height="94" rx="4"/>${face(i, 154, y, 1)}${gTxt('rc-n', 184, y - 3, cases[i][1])}${gTxt('rc-s', 184, y + 16, cases[i][2])}`).join('')}
          ${gTxt('g-l', 377, 122, tr('subscribe', 'đăng ký'), 'middle')}${gTxt('g-l', 377, 195, tr('events', 'sự kiện'), 'middle')}
          ${G([499, 154, 110, 86, 1])}${Q([653, 154, 110, 86, 1])}${gTxt('q-n', 653, 102, '', 'middle')}${PR([807, 154, 110, 86, 1])}${db(653, 311, 112, 86)}${SR([807, 311, 110, 86, 1])}
          ${web(906, 214, 130, 184)}<g data-from="9"><rect class="br-new" x="918" y="302" width="106" height="20" rx="4"/><circle class="br-dot" cx="929" cy="312" r="3.5"/><path d="M939 312h70" stroke="var(--on-signal)" stroke-width="3" stroke-linecap="round"/></g><rect class="br-row" x="918" y="330" width="106" height="20" rx="4"/><rect class="br-row" x="918" y="358" width="106" height="20" rx="4"/></g>${bell(971, 276)}`,
      },
      nr: {
        vb: [360, 532],
        e: {
          c1: [
            [63, 38],
            [63, 60],
          ],
          c2: [
            [180, 38],
            [180, 60],
          ],
          c3: [
            [297, 38],
            [297, 60],
          ],
          sub: [
            [48, 284],
            [48, 218],
          ],
          evt: [
            [82, 218],
            [82, 284],
          ],
          'gw-q': [
            [114, 318],
            [131, 318],
          ],
          'q-p': [
            [229, 318],
            [246, 318],
          ],
          'p-db': [
            [278, 352],
            [278, 366],
            [180, 366],
            [180, 382],
          ],
          'p-s': [
            [312, 352],
            [312, 382],
          ],
          's-web': [
            [295, 450],
            [295, 478],
          ],
        },
        under: () =>
          `<rect class="g-grp" x="6" y="248" width="348" height="212" rx="6"/>${gTxt('g-h', 344, 271, tr('Our camera server', 'Camera server của chúng tôi'), 'end')}`,
        over: () => `<g data-on="${h.on('rec')}"><rect class="rc-bg" x="6" y="60" width="348" height="158" rx="6"/></g>${gTxt('rc-t', 20, 82, tr('Recorder (NVR)', 'Đầu ghi (NVR)'))}
          ${[63, 180, 297].map((x, i) => `<g data-on="${h.on('cams')}">${cam(x, 18, 1)}</g>${gTxt('g-l', x + 18, 22, ['03', '14', '21'][i])}<rect class="rc-tile" x="${x - 56}" y="92" width="112" height="${lang === 'en' ? 116 : 124}" rx="4"/>${face(i, x, 123, 0.85)}${gTxt('rc-n', x, lang === 'en' ? 168 : 164, cases[i][1], 'middle')}${[tr(['not staff'], ['không phải', 'nhân viên']), tr(['in a closed', 'zone'], ['vào khu', 'vực không', 'được phép']), [cases[2][2]]][i].map((w, n) => gTxt('rc-s', x, (lang === 'en' ? 184 : 180) + n * 15, w, 'middle')).join('')}`).join('')}
          ${gTxt('g-l', 92, 238, tr('subscribe, then events', 'đăng ký, rồi nhận sự kiện'))}
          ${G([65, 318, 98, 68, 1])}${Q([180, 318, 98, 68, 1])}${gTxt('q-n', 166, 373, '', 'end')}${PR([295, 318, 98, 68, 1])}${db(180, 416, 98, 68)}${SR([295, 416, 98, 68, 1])}
          ${gBox(h, 'web', [180, 503, 348, 50], 'bell', tr('Browser', 'Trình duyệt'), tr('live view and alert list', 'màn hình live và danh sách cảnh báo'))}<g data-from="9" class="g-plus"><circle cx="46" cy="492" r="10"/><text x="46" y="496" text-anchor="middle">+1</text></g>`,
      },
    };
  },
  lanes: (h) => {
    const C = [
        ['Singapore', 'Singapore'],
        ['Japan', 'Nhật Bản'],
        ['Vietnam', 'Việt Nam'],
        ['Australia', 'Úc'],
        ['US', 'Mỹ'],
        ['UK', 'Anh'],
      ].map((c) => tr(...c)),
      W = [118, 146, 92, 126, 78, 152];
    const pill = (i, x, y, w, ht, s) =>
      `<g class="g-n${i ? ' g-oth' : ' g-me'}" data-on="${i ? '-1' : h.on('me')}"><rect class="bg" x="${x - w / 2}" y="${y - ht / 2}" width="${w}" height="${ht}" rx="5"/><text class="ti" x="${x}" y="${y + 5}" text-anchor="middle">${s || C[i]}</text></g>`;
    const q = (x, y) =>
      [-17, -5, 7]
        .map((d) => `<rect class="q-m" x="${x + d}" y="${y - 7}" width="9" height="14" rx="2"/>`)
        .join('');
    const an = (x, y, w, ht, k, dy = 23, bx = 134) =>
      `<g class="g-w" data-on="${h.on('an')}"><rect class="bg" x="${x}" y="${y}" width="${w}" height="${ht}" rx="6"/><path class="bar" d="M${x + 1} ${y + 36}V${y + 6}q0 -5 5 -5H${x + w - 6}q5 0 5 5V${y + 36}Z"/>${gTxt('wt', x + 16, y + 24, 'Analytics')}${C.map((c, i) => `<text class="g-l${i ? '' : ' me'}" x="${x + 16}" y="${y + 60 + i * dy - (23 - dy)}">${c}</text><rect class="an-bar${i ? '' : ' me'}" x="${x + bx}" y="${y + 50 + i * dy - (23 - dy)}" width="${W[i] * k}" height="11" rx="3"/>`).join('')}</g>`;
    const Y = (i) => 40 + i * 58;
    return {
      label: tr(
        'Six client companies share one gateway. A learner from Singapore passes it into the course service, the queue, Teams or Zoom, and analytics, without touching the other companies’ data.',
        'Sáu công ty khách dùng chung một gateway. Học viên ở Singapore đi qua đó vào course service, hàng đợi, Teams hoặc Zoom rồi analytics, không đụng dữ liệu công ty khác.',
      ),
      wd: {
        vb: [960, 370],
        e: {
          'me-gw': [
            [164, 40],
            [242, 40],
          ],
          x1: [
            [164, 98],
            [242, 98],
          ],
          x2: [
            [164, 156],
            [242, 156],
          ],
          x3: [
            [164, 214],
            [242, 214],
          ],
          x4: [
            [164, 272],
            [242, 272],
          ],
          x5: [
            [164, 330],
            [242, 330],
          ],
          'gw-course': [
            [362, 98],
            [414, 98],
          ],
          'course-q': [
            [507, 134],
            [507, 236],
          ],
          'q-meet': [
            [592, 272],
            [696, 272],
          ],
          'meet-an': [
            [790, 236],
            [790, 200],
          ],
        },
        over: () => `${C.map((c, i) => pill(i, 90, Y(i), 148, 42)).join('')}<g class="g-n" data-on="${h.on('gw')}"><rect class="bg" x="242" y="14" width="120" height="342" rx="6"/>${sic('link', 302, 158, 1.3)}<text class="ti" x="302" y="200" text-anchor="middle">Gateway</text><text class="su" x="302" y="219" text-anchor="middle">${tr('finds the tenant', 'xác định tenant')}</text></g>
          ${gBox(h, 'course', [507, 98, 186, 72], 'book', 'Course service', tr('per tenant', 'riêng từng tenant'))}${gBox(h, 'q', [507, 272, 170, 80, 1], '', 'RabbitMQ', tr('slow work waits here', 'việc chậm chờ ở đây'), q(507, 254))}${gBox(h, 'meet', [790, 272, 188, 72], 'call', tr('Teams or Zoom', 'Teams hoặc Zoom'), tr('makes meetings', 'tạo cuộc họp'))}${an(634, 14, 312, 186, 1.02)}`,
      },
      nr: {
        vb: [360, 494],
        e: {
          'me-gw': [
            [33, 54],
            [33, 80],
          ],
          x1: [
            [92, 54],
            [92, 80],
          ],
          x2: [
            [151, 54],
            [151, 80],
          ],
          x3: [
            [209, 54],
            [209, 80],
          ],
          x4: [
            [268, 54],
            [268, 80],
          ],
          x5: [
            [327, 54],
            [327, 80],
          ],
          'gw-course': [
            [92, 130],
            [92, 156],
          ],
          'course-q': [
            [172, 192],
            [188, 192],
          ],
          'q-meet': [
            [268, 228],
            [268, 254],
          ],
          'meet-an': [
            [180, 304],
            [180, 330],
          ],
        },
        over: () =>
          `${gTxt('g-l', 8, 14, tr('Client companies', 'Các công ty khách'))}${['SG', 'JP', 'VN', 'AU', 'US', 'UK'].map((c, i) => pill(i, [33, 92, 151, 209, 268, 327][i], 38, 50, 32, c)).join('')}${gBox(h, 'gw', [180, 105, 344, 50], 'link', 'Gateway', tr('finds the tenant', 'xác định tenant'))}${gBox(h, 'course', [90, 192, 170, 72, 1], 'book', 'Course service', tr('per tenant', 'riêng từng tenant'))}${gBox(h, 'q', [270, 192, 170, 72, 1], '', 'RabbitMQ', tr('slow work waits here', 'việc chậm chờ ở đây'), q(270, 175))}${gBox(h, 'meet', [180, 279, 344, 50], 'call', tr('Teams or Zoom', 'Teams hoặc Zoom'), tr('makes meetings', 'tạo cuộc họp'))}${an(8, 330, 344, 160, 1.1, 19, 158)}`,
      },
    };
  },
};
function systems(cfg) {
  const idx = (f) =>
    cfg.steps
      .map((s, i) => (f(s) ? i : -1))
      .filter((i) => i >= 0)
      .join(' ') || '-1';
  const runs = (s) => (s.run || []).flat();
  const h = { on: (id) => idx((s) => (s.on || []).includes(id)) },
    sc = SCENES[cfg.scene](h);
  return ['wd', 'nr']
    .map((k) => {
      const v = sc[k];
      const lines = Object.entries(v.e)
        .map(
          ([id, p]) =>
            `<path class="g-e" data-e="${id}" data-id="${id}" data-on="${idx((s) => runs(s).some((r) => r === id || r === '-' + id))}" d="${gPath(p)}"/><path class="g-a" data-id="+${id}" data-on="${idx((s) => runs(s).includes(id))}" d="${gTip(p[p.length - 2], p[p.length - 1])}"/><path class="g-a" data-id="-${id}" data-on="${idx((s) => runs(s).includes('-' + id))}" d="${gTip(p[1], p[0])}"/>`,
        )
        .join('');
      return `<svg class="stg g ${k}" viewBox="${v.vb.length > 2 ? v.vb.join(' ') : '0 0 ' + v.vb.join(' ')}" role="img" aria-label="${sc.label}">${v.under ? v.under() : ''}${lines}<g class="g-pks"></g>${v.over()}</svg>`;
    })
    .join('');
}
/* packets travel along the lines of the current step, one group after another; nothing is left on the picture afterwards */
function runPackets(sv, groups, alive) {
  const layer = $('.g-pks', sv);
  if (!layer) return;
  layer.innerHTML = '';
  if (reduce || !groups || !groups.length || !sv.getClientRects().length) return;
  let g = 0;
  const go = () => {
    if (!alive() || g >= groups.length) {
      layer.innerHTML = '';
      return;
    }
    const set = groups[g++].map((r) => {
      const back = r[0] === '-',
        path = $(`[data-e="${back ? r.slice(1) : r}"]`, sv),
        c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('r', '7');
      c.setAttribute('class', 'g-pk');
      layer.appendChild(c);
      return { path, c, back, len: path.getTotalLength() };
    });
    const ms = Math.min(1000, Math.max(520, Math.max(...set.map((x) => x.len)) * 5)),
      t0 = performance.now();
    const tick = (now) => {
      if (!alive()) return;
      const k = Math.min(1, Math.max(0, (now - t0) / ms)),
        e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
      set.forEach((x) => {
        const pt = x.path.getPointAtLength(x.len * (x.back ? 1 - e : e));
        x.c.setAttribute('cx', pt.x);
        x.c.setAttribute('cy', pt.y);
      });
      if (k < 1) requestAnimationFrame(tick);
      else {
        layer.innerHTML = '';
        go();
      }
    };
    requestAnimationFrame(tick);
  };
  go();
}
/* Renderers: fixed in code, one per kind of picture. The admin never sends markup, only the scenario above. */
const RENDERERS = {
  envelope: (cfg) =>
    SVG(
      'stg-port',
      `<path class="sg-line dash" d="M60 120H580"/>
      ${box(55, 120, 62, 62, '0', tr('Visitor', 'Khách'), 'user')}
      <g data-on="1"><rect class="sg-wall" x="138" y="50" width="34" height="140" rx="6"/></g><text class="sg-t" x="155" y="214" text-anchor="middle">Cloudflare</text>
      <g data-from="1" data-to="1" class="sg-bot"><rect x="98" y="66" width="22" height="15" rx="2"/><path d="M98 66l11 8 11-8"/><text x="109" y="60" text-anchor="middle">bot</text></g>
      ${box(255, 120, 62, 62, '2', tr('Next.js site', 'Site Next.js'), 'web')}
      ${box(355, 120, 62, 62, '3', '.NET API', 'server')}
      ${cyl(460, 124, '4', 'PostgreSQL')}
      <g data-from="4" class="sg-badge"><rect x="397" y="40" width="126" height="24" rx="6"/><text x="460" y="56" text-anchor="middle">${tr('deletes in 6 months', 'tự xóa sau 6 tháng')}</text></g>
      <g data-on="5"><rect class="sg-box" x="556" y="78" width="52" height="88" rx="6"/><path class="sg-line" d="M574 154h16"/></g><text class="sg-t" x="582" y="190" text-anchor="middle">Admin</text>
      <g data-from="5" class="sg-badge"><rect x="550" y="96" width="64" height="22" rx="4"/><text x="582" y="111" text-anchor="middle">2FA ✓</text></g>
      <g class="sg-tok"><rect x="-13" y="-9" width="26" height="18" rx="2"/><path d="M-13 -9l13 10 13-10"/></g>`,
      tr(
        'A message travels from the visitor through Cloudflare, the site and the API into the database, then to the admin.',
        'Tin nhắn đi từ khách qua Cloudflare, site và API vào database, rồi tới admin.',
      ),
    ),
  'pc-grid': (cfg) =>
    SVG(
      'stg-qc',
      `${Array.from({ length: 60 }, (_, i) => `<rect class="sg-pc" data-pc="${i}" x="${18 + (i % 10) * 26}" y="${30 + Math.floor(i / 10) * 26}" width="20" height="15" rx="3"/>`).join('')}
      <text class="sg-t sm" x="18" y="200">${tr('Each square stands for about', 'Mỗi ô là khoảng')}</text><text class="sg-t sm" x="18" y="216">${tr('85 of the 5,070 computers', '85 trong 5.070 máy')}</text>
      <rect class="sg-card" x="300" y="22" width="322" height="200" rx="6"/>
      <g data-show="0">${[tr('Disk health', 'Ổ đĩa'), tr('Memory', 'Bộ nhớ'), tr('Battery', 'Pin'), tr('Drivers', 'Driver')].map((x, i) => `<rect class="sg-chk" x="324" y="${56 + i * 34}" width="16" height="16" rx="4"/><text class="sg-tb" x="352" y="${69 + i * 34}">${x}</text>`).join('')}<text class="sg-t" x="324" y="44">${tr('Checklist: office laptop, v3', 'Checklist: laptop văn phòng, v3')}</text></g>
      <g data-show="1"><text class="sg-big qc-n" x="461" y="118" text-anchor="middle">0</text><text class="sg-t" x="461" y="146" text-anchor="middle">${tr('computers checked', 'máy đã kiểm')}</text></g>
      <g data-show="2"><text class="sg-big" x="461" y="118" text-anchor="middle">201</text><text class="sg-t" x="461" y="146" text-anchor="middle">POST /results, PC-0412</text></g>
      <g data-show="3"><text class="sg-t" x="324" y="44">${tr('PC-0412, last 7 runs', 'PC-0412, 7 lần gần nhất')}</text>${[60, 64, 58, 70, 66, 72, 40].map((h, i) => `<rect class="sg-bar${i === 6 ? ' bad' : ''}" x="${340 + i * 38}" y="${196 - h * 1.8}" width="22" height="${h * 1.8}" rx="3"/>`).join('')}</g>
      <g data-show="4"><rect class="sg-xl" x="410" y="58" width="102" height="118" rx="8"/><path class="sg-xlg" d="M410 96h102M410 124h102M410 152h102M444 58v118M478 58v118"/><text class="sg-t" x="461" y="200" text-anchor="middle">qc-report.xlsx, ${tr('5,070 rows', '5.070 dòng')}</text></g>
      <g class="sg-tok ring"><rect x="-14" y="-11" width="28" height="22" rx="5"/></g>`,
      tr(
        'A grid of computers turns green as the agents report their checks.',
        'Lưới máy tính chuyển xanh khi agent báo kết quả.',
      ),
    ),
  'two-tanks': (cfg) =>
    SVG(
      'stg-nhg',
      `<rect class="sg-tank" x="28" y="36" width="112" height="164" rx="6"/><rect class="sg-lv lv-a" x="34" y="42" width="100" height="152" rx="6"/><text class="sg-t" x="84" y="224" text-anchor="middle">${tr('Legacy system', 'Hệ thống cũ')}</text>
      <path class="sg-pipe" d="M140 118H500"/>
      ${[
        [220, tr('Export', 'Xuất'), '1'],
        [320, tr('Map and clean', 'Ánh xạ, làm sạch'), '2'],
      ]
        .map(
          ([x, l, on]) =>
            `<g data-on="${on}"><circle class="sg-box" cx="${x}" cy="118" r="18"/></g><text class="sg-t" x="${x}" y="160" text-anchor="middle">${l}</text>`,
        )
        .join('')}
      <rect class="sg-tank" x="500" y="36" width="112" height="164" rx="6"/><rect class="sg-lv lv-b" x="506" y="42" width="100" height="152" rx="6"/><text class="sg-t" x="556" y="224" text-anchor="middle">${tr('New LMS', 'LMS mới')}</text>
      <g data-from="4" class="sg-badge sg-match"><path class="sg-line" d="M140 188H500"/><rect x="200" y="176" width="240" height="24" rx="6"/><text x="320" y="192" text-anchor="middle">${tr('1,000 of 1,000 records match', 'Đủ 1.000 / 1.000 hồ sơ')}</text></g>
      <g data-from="5" class="sg-ppl">${[0, 1, 2, 3].map((i) => sic('user', 526 + i * 20, 22, 0.8)).join('')}</g>
      <g class="sg-tok blk"><rect x="-17" y="-10" width="34" height="20" rx="4"/></g>`,
      tr(
        'Records flow in batches from the legacy tank, through export and mapping, into the new LMS tank, then both sides are counted.',
        'Dữ liệu chảy theo lô từ bồn cũ, qua xuất và ánh xạ, vào bồn LMS mới, rồi đếm lại hai bên.',
      ),
    ),
  systems: (cfg) => systems(cfg),
};
/* phone drawings of the three older simulations: same parts, stacked for a narrow screen */
const PHONE = {
  envelope: () => {
    const mv = [
      [60, 34],
      [180, 34],
      [300, 34],
      [300, 170],
      [180, 170],
      [60, 240],
    ]
      .map((p) => p.join(','))
      .join(' ');
    return `<svg class="stg stg-port nr" viewBox="0 0 360 320" role="img" aria-label="${tr('A message travels from the visitor through Cloudflare, the site and the API into the database, then to the admin.', 'Tin nhắn đi từ khách qua Cloudflare, site và API vào database, rồi tới admin.')}"><path class="sg-line dash" d="M94 86H154M206 86H266M300 142V188M266 222H206M154 222H94"/>
      ${box(60, 86, 62, 62, '0', tr('Visitor', 'Khách'), 'user')}<g data-on="1"><rect class="sg-wall" x="163" y="50" width="34" height="74" rx="6"/></g><text class="sg-t" x="180" y="144" text-anchor="middle">Cloudflare</text>
      <g data-from="1" data-to="1" class="sg-bot"><rect x="118" y="56" width="22" height="15" rx="2"/><path d="M118 56l11 8 11-8"/><text x="129" y="50" text-anchor="middle">bot</text></g>
      ${box(300, 86, 62, 62, '2', tr('Next.js site', 'Site Next.js'), 'web')}${box(300, 222, 62, 62, '3', '.NET API', 'server')}${cyl(180, 226, '4', 'PostgreSQL')}
      <g data-from="4" class="sg-badge"><rect x="96" y="288" width="168" height="24" rx="6"/><text x="180" y="304" text-anchor="middle">${tr('deletes in 6 months', 'tự xóa sau 6 tháng')}</text></g>
      <g data-on="5"><rect class="sg-box" x="29" y="178" width="62" height="88" rx="6"/><path class="sg-line" d="M52 256h16"/></g><text class="sg-t" x="60" y="286" text-anchor="middle">Admin</text><g data-from="5" class="sg-badge"><rect x="28" y="196" width="64" height="22" rx="4"/><text x="60" y="211" text-anchor="middle">2FA ✓</text></g>
      <g class="sg-tok" data-mv="${mv}"><rect x="-13" y="-9" width="26" height="18" rx="2"/><path d="M-13 -9l13 10 13-10"/></g></svg>`;
  },
  'pc-grid': () => {
    const wide = RENDERERS['pc-grid'](),
      i = wide.indexOf('<rect class="sg-card"'),
      j = wide.indexOf('<g class="sg-tok ring">');
    return `<svg class="stg stg-qc nr" viewBox="0 0 360 424" role="img" aria-label="${tr('A grid of computers turns green as the agents report their checks.', 'Lưới máy tính chuyển xanh khi agent báo kết quả.')}">${Array.from({ length: 60 }, (_, n) => `<rect class="sg-pc" data-pc="${n}" x="${20 + (n % 10) * 33}" y="${10 + Math.floor(n / 10) * 26}" width="24" height="17" rx="3"/>`).join('')}
      <text class="sg-t sm" x="19" y="177">${tr('One square is about 85', 'Một ô là khoảng 85')}</text><text class="sg-t sm" x="19" y="193">${tr('of the 5,070 computers', 'trong 5.070 máy')}</text><g transform="translate(-281 180)">${wide.slice(i, j)}</g>
      <g class="sg-tok ring" data-mv="131,70 131,70 131,70 131,70 131,70"><rect x="-16" y="-12" width="32" height="24" rx="5"/></g></svg>`;
  },
  'two-tanks':
    () => `<svg class="stg stg-nhg nr" viewBox="0 0 360 312" role="img" aria-label="${tr('Records flow in batches from the legacy tank, through export and mapping, into the new LMS tank, then both sides are counted.', 'Dữ liệu chảy theo lô từ bồn cũ, qua xuất và ánh xạ, vào bồn LMS mới, rồi đếm lại hai bên.')}"><path class="sg-pipe" d="M58 182V252H302V182"/>
      <text class="sg-t" x="58" y="20" text-anchor="middle">${tr('Legacy system', 'Hệ thống cũ')}</text><rect class="sg-tank" x="12" y="32" width="92" height="150" rx="6"/><rect class="sg-lv lv-a" x="18" y="38" width="80" height="138" rx="6"/>
      <text class="sg-t" x="302" y="20" text-anchor="middle">${tr('New LMS', 'LMS mới')}</text><rect class="sg-tank" x="256" y="32" width="92" height="150" rx="6"/><rect class="sg-lv lv-b" x="262" y="38" width="80" height="138" rx="6"/>
      ${[
        [92, tr('Export', 'Xuất'), '1'],
        [180, tr('Map and clean', 'Ánh xạ, làm sạch'), '2'],
      ]
        .map(
          ([x, l, on]) =>
            `<g data-on="${on}"><circle class="sg-box" cx="${x}" cy="252" r="18"/></g><text class="sg-t" x="${x}" y="294" text-anchor="middle">${l}</text>`,
        )
        .join('')}
      <g data-from="4" class="sg-badge sg-match"><path class="sg-line" d="M104 88H256"/><rect x="108" y="68" width="144" height="40" rx="6"/><text x="180" y="85" text-anchor="middle">${tr('1,000 of 1,000', 'Đủ 1.000 / 1.000')}</text><text x="180" y="101" text-anchor="middle">${tr('records match', 'hồ sơ')}</text></g><g data-from="5" class="sg-ppl">${[0, 1, 2, 3].map((i) => sic('user', 150 + i * 20, 130, 0.8)).join('')}</g>
      <g class="sg-tok blk" data-mv="58,60 92,252 180,252 302,150 302,150 302,60"><rect x="-17" y="-10" width="34" height="20" rx="4"/></g></svg>`,
};
/* The picture as `draw` in `initFlow` leaves it at the first step, written into the markup: the page shows it before the script
   runs and nothing moves when it does. The tags are the ones of this file, so a tag never holds a '>' inside a value. */
function firstPicture(html, f) {
  const add = (tag, cls) =>
    / class="/.test(tag)
      ? tag.replace(/ class="/, ` class="${cls} `)
      : tag.replace(/^<\w+/, `$& class="${cls}"`);
  const move = (tag, [x, y]) =>
    tag.replace(/^<\w+/, `$& style="transform:translate(${x}px, ${y}px)"`);
  const value = (tag, name) => tag.match(new RegExp(` data-${name}="([^"]*)"`))?.[1];
  let picture = 0,
    token = false;
  return html.replace(/<[a-z][^>]*>/g, (tag) => {
    if (/ class="stg /.test(tag)) {
      picture++;
      return tag.replace(/ class="stg [^"]*/, '$& st-0');
    }
    const on = value(tag, 'on'),
      from = value(tag, 'from'),
      to = value(tag, 'to'),
      show = value(tag, 'show'),
      mv = value(tag, 'mv');
    let out = tag;
    if (on !== undefined && on.split(' ').map(Number).includes(0)) out = add(out, 'lit');
    if ((from !== undefined || to !== undefined) && +(from ?? -1) <= 0 && +(to ?? 99) >= 0)
      out = add(out, 'vis');
    if (show !== undefined && +show === 0) out = add(out, 'vis');
    if (mv !== undefined) out = move(out, mv.split(' ')[0].split(','));
    else if (picture === 1 && !token && f.steps[0].p && / class="sg-tok/.test(tag)) {
      token = true;
      out = move(out, f.steps[0].p);
    }
    return out;
  });
}
/* the first lines of the log as the server writes them, without a time: the script empties the list and writes them again */
const idleLines = (lines = []) =>
  lines
    .map(
      ([who, msg, cls = '']) =>
        `<li class="${esc(cls)}"><span class="t"></span><span class="who">${esc(who)}</span><span class="msg">${esc(msg)}</span></li>`,
    )
    .join('');
function flowBlock(id) {
  const f = FLOWS[id],
    s = f.steps[0],
    words = lang === 'en' ? s.en : s.vi;
  return `<div class="flow" id="flow" data-id="${esc(id)}"><div class="flow-stage" data-parity="flow-stage">${firstPicture(RENDERERS[f.renderer](f).replace('class="stg stg-', 'class="stg wd stg-') + (PHONE[f.renderer] ? PHONE[f.renderer]() : ''), f)}</div>${f.note ? `<p class="flow-note">${esc(tr(...f.note))}</p>` : ''}
    <div class="flow-body${f.hold ? ' hs' : ''}"><div class="flow-cap" data-parity="flow-caption" aria-live="polite"><span class="flow-n" id="flow-n">${t('pStep')} 1 / ${f.steps.length}</span><b id="flow-h">${esc(words[0])}</b><p id="flow-p">${esc(words[1])}</p>${s.link ? `<a class="d-link" id="flow-l" href="${esc(s.link[0])}">${esc(tr(s.link[1], s.link[2]))}</a>` : '<a class="d-link" id="flow-l" href="#/" hidden></a>'}</div>
    <div class="flow-ctl"><button class="btn" type="button" id="flow-prev" data-parity="flow-prev" disabled>${t('pBack')}</button><button class="btn primary" type="button" id="flow-next" data-parity="flow-next">${f.steps.length === 1 ? tr('Run it again', 'Chạy lại') : t('pNext')}</button><button class="btn" type="button" id="flow-play" data-parity="flow-play">${tr('Play it all', 'Chạy hết')}</button></div>${f.hold ? `<label class="sw flow-hold"><input type="checkbox" id="flow-hold" data-parity="flow-hold" /> ${esc(tr(...f.hold.label))}</label>` : ''}
    <details class="lk-log loan-log"><summary>${t('xShowLog')}</summary><header><span>${t('xLog')}</span><small>${t('xIllus')}</small></header><div role="log" aria-live="polite"><ol id="log" data-parity="flow-log">${idleLines(s.log)}</ol></div></details></div></div>`;
}
function initFlow() {
  const wrap = $('#flow');
  if (!wrap) return;
  const f = FLOWS[wrap.dataset.id],
    svs = $$('.stg', wrap),
    sv = svs[0],
    tok = $('.sg-tok:not([data-mv])', sv),
    H = f.hold;
  let st = 0,
    timer = null,
    held = 0,
    qcT = null,
    turn = 0,
    stuck = false;
  clockMs = Date.now();
  logQ = Promise.resolve();
  logMax = 99;
  const cap = (h, p) => {
    $('#flow-h').textContent = h;
    $('#flow-p').textContent = p;
  };
  const qc = () => {
    clearInterval(qcT);
    const sets = svs.map((v) => $$('.sg-pc', v)),
      pcs = sets[0],
      num = (s) =>
        $$('.qc-n', wrap).forEach((e) => {
          e.textContent = s;
        }),
      mark = (i, s) =>
        sets.forEach((x) => {
          x[i].dataset.s = s;
        });
    sets.flat().forEach((r) => r.removeAttribute('data-s'));
    if (st < 1) return num('0');
    const bad = (i) => (i === 23 || i === 41 ? 'bad' : 'ok');
    if (st > 1 || reduce) {
      pcs.forEach((r, i) => mark(i, bad(i)));
      return num(tr('5,070', '5.070'));
    }
    let k = 0;
    qcT = setInterval(() => {
      if (k >= pcs.length) return clearInterval(qcT);
      mark(k, bad(k));
      k++;
      num(Math.round((5070 * k) / pcs.length).toLocaleString(tr('en-US', 'vi-VN')));
    }, 22);
  };
  const draw = (log) => {
    const s = f.steps[st],
      me = ++turn;
    logMax = st;
    svs.forEach((v) => {
      v.setAttribute('class', v.getAttribute('class').replace(/ st-\d+/g, '') + ' st-' + st);
      $$('[data-on]', v).forEach((e) =>
        e.classList.toggle('lit', e.dataset.on.split(' ').map(Number).includes(st)),
      );
      $$('[data-from],[data-to]', v).forEach((e) => {
        const a = e.dataset.from === undefined ? -1 : +e.dataset.from,
          b = e.dataset.to === undefined ? 99 : +e.dataset.to;
        e.classList.toggle('vis', st >= a && st <= b);
      });
      $$('[data-show]', v).forEach((e) => e.classList.toggle('vis', +e.dataset.show === st));
      $$('[data-mv]', v).forEach((e) => {
        const [x, y] = e.dataset.mv.split(' ')[st].split(',');
        e.style.transform = `translate(${x}px, ${y}px)`;
      });
      runPackets(v, log ? s.run : null, () => me === turn && v.isConnected);
    });
    mark();
    if (tok) tok.style.transform = `translate(${s.p[0]}px, ${s.p[1]}px)`;
    $('#flow-n').textContent = `${t('pStep')} ${st + 1} / ${f.steps.length}`;
    cap(...(lang === 'en' ? s.en : s.vi));
    const l = $('#flow-l');
    l.hidden = !s.link;
    if (s.link) {
      l.href = s.link[0];
      l.textContent = tr(s.link[1], s.link[2]);
    }
    $('#flow-prev').disabled = st === 0;
    $('#flow-next').textContent =
      st === f.steps.length - 1 ? tr('Run it again', 'Chạy lại') : t('pNext');
    if (wrap.dataset.id === 'pc-quality-check-platform') qc();
    if (log && s.log) play(s.log, st);
  };
  const hold = $('#flow-hold'),
    num = (s) => s.replace('{n}', held),
    count = (s) =>
      $$('.q-n', wrap).forEach((e) => {
        e.textContent = s;
      });
  /* the switch is on: what is out of order is marked. Stopped by it: only the part that holds the work stays lit */
  const mark = () => {
    if (!H) return;
    wrap.classList.toggle('held', stuck);
    const bad = !hold.checked ? [] : stuck ? H.bad : H.off;
    svs.forEach((v) => {
      v.classList.toggle(H.cls, hold.checked);
      v.classList.toggle('stuck', stuck);
      if (stuck) $$('.lit', v).forEach((e) => e.classList.remove('lit'));
      $$('[data-id]', v).forEach((e) => {
        e.classList.toggle('bad', bad.includes(e.dataset.id));
        if (stuck && H.on.includes(e.dataset.id)) e.classList.add('lit');
      });
    });
  };
  const back = (to) => {
    st = to;
    stuck = false;
    held = 0;
    count('');
    $$('#log li').forEach((li) => {
      if (+li.dataset.step > st) li.remove();
    });
    draw(false);
  };
  /* the step where the switch bites: picture, words and log say so at once, and pressing Next again changes nothing but the count */
  const halt = () => {
    const first = !stuck;
    stop();
    held++;
    stuck = true;
    if (first) {
      st = H.before - 1;
      logRewind(st);
      draw(false);
    }
    const c = lang === 'en' ? H.en : H.vi;
    cap(c[0], num(c[1]));
    $('#flow-n').textContent =
      `${t('pStep')} ${st + 1} / ${f.steps.length}, ${tr('stopped', 'đang dừng')}`;
    if (H.count) count(held + ' ' + t('queued'));
    const me = turn;
    svs.forEach((v) => runPackets(v, H.run, () => me === turn && v.isConnected));
    play(
      (first ? H.log : H.more).map((x) => [
        x[0],
        num(x[1]).replace('{e}', 7780 + held),
        x[2],
        x[3],
      ]),
      st,
    );
  };
  followLog();
  const next = () => {
    if (stuck) return halt();
    if (st === f.steps.length - 1) {
      st = 0;
      $('#log').innerHTML = '';
    } else st++;
    if (hold && hold.checked && st === H.before - 1) return halt();
    draw(true);
  };
  /* keep the part of the picture this step is about on screen: on phones the words stick under the header and the buttons above the tab bar */
  const phone = matchMedia('(max-width: 47.99rem)');
  const bring = (asked) => {
    const v = svs.find((x) => x.getClientRects().length);
    if (!v) return;
    const stage = $('.flow-stage', wrap).getBoundingClientRect(),
      head = $('.site-header')?.getBoundingClientRect().bottom ?? 0,
      capEl = $('.flow-cap', wrap),
      y = scrollY;
    let want = y;
    if (!asked && (stage.bottom < head || stage.top > innerHeight))
      return; /* they scrolled away: leave them there */
    if (phone.matches) {
      const stuck = getComputedStyle(capEl).position === 'sticky',
        top = head + (stuck ? capEl.offsetHeight : 0) + 8,
        low =
          innerHeight - ($('.tab-bar')?.offsetHeight ?? 0) - $('.flow-ctl', wrap).offsetHeight - 10,
        base = y + stage.top - top;
      const b = $$('.lit, [data-id].bad', v)
        .filter((e) => !e.matches('.g-a'))
        .map((e) => e.getBoundingClientRect());
      if (!b.length) return;
      const hi = y + Math.min(...b.map((q) => q.top)),
        lo = y + Math.max(...b.map((q) => q.bottom));
      want = Math.max(y, base);
      if (hi - want < top) want = Math.max(base, hi - top);
      if (lo - want > low) want = lo - low;
    } else {
      const t0 = capEl.getBoundingClientRect().top;
      if (t0 >= head && stage.bottom <= innerHeight) return;
      want = y + t0 - head - 14;
    }
    if (Math.abs(want - y) > 6) scrollTo({ top: want, behavior: reduce ? 'instant' : 'smooth' });
  };
  const stop = () => {
    clearInterval(timer);
    timer = null;
    $('#flow-play').textContent = tr('Play it all', 'Chạy hết');
  };
  if (hold)
    hold.onchange = () => {
      stop();
      if (hold.checked) {
        if (st >= H.before - 1) halt();
        else mark();
        return;
      }
      if (!stuck) return mark();
      const lines = H.backLog.map((x) => [x[0], num(x[1]), x[2], x[3]]);
      stuck = false;
      held = 0;
      count('');
      draw(false);
      play(lines, st);
      cap(...(lang === 'en' ? H.backEn : H.backVi));
    };
  $('#flow-next').onclick = () => {
    stop();
    next();
    if (phone.matches) bring(true);
  };
  $('#flow-prev').onclick = () => {
    stop();
    if (st > 0) back(st - 1);
    if (phone.matches) bring(true);
  };
  $('#flow-play').onclick = () => {
    if (timer) return stop();
    if (stuck) return next();
    if (st === f.steps.length - 1) {
      st = 0;
      $('#log').innerHTML = '';
      draw(true);
    }
    bring(true);
    $('#flow-play').textContent = tr('Pause', 'Dừng');
    timer = setInterval(
      () => {
        if (!wrap.isConnected) return clearInterval(timer);
        next();
        if (st === f.steps.length - 1) stop();
        bring(false);
      },
      reduce ? 700 : f.scene ? 3200 : 1700,
    );
  };
  $('#log').innerHTML = '';
  draw(true);
  return () => {
    clearInterval(timer);
    clearInterval(qcT);
    turn++; /* the packets still on their way stop */
    logDrop();
  };
}

/* the cabinet on the Smart Cabinet page: reader and screen on top, six doors with smoked glass, door 03 opens */
const LC_T = [
  '<rect x="14" y="26" width="26" height="12" rx="4"/><rect x="40" y="30" width="30" height="4"/>',
  '<rect x="14" y="29" width="46" height="6" rx="2"/><rect x="55" y="19" width="13" height="26" rx="2"/>',
  '<path class="ln" stroke-width="7" d="M22 32H56"/><circle cx="60" cy="32" r="11"/><path class="ho" d="M60 28h12v8H60z"/><circle cx="20" cy="32" r="8.5"/><circle class="ho" cx="20" cy="32" r="4"/>',
  '<circle cx="21" cy="32" r="10"/><circle cx="44" cy="32" r="8.5"/><circle cx="64" cy="32" r="7"/><circle class="ho" cx="21" cy="32" r="5"/><circle class="ho" cx="44" cy="32" r="4"/><circle class="ho" cx="64" cy="32" r="3"/>',
  '<path class="ln" stroke-width="6" d="M18 42H58V20"/>',
  '<path class="ln" stroke-width="6" d="M16 23L50 34M16 43L50 32"/><ellipse cx="60" cy="33" rx="12" ry="7"/>',
];
function cabinetArt() {
  const door = (n) => {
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
    tr(
      '<tspan x="31" y="37">DOOR 03</tspan><tspan font-size="0"> </tspan><tspan x="31" dy="14">OPEN</tspan>',
      'MỞ CỬA 03',
    ),
    tr('LOAN SAVED', 'ĐÃ GHI'),
  ];
  return `<svg viewBox="0 0 212 318"><defs><linearGradient id="lc-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9d1d7"/><stop offset="0.5" stop-color="#b3bdc5"/><stop offset="1" stop-color="#8f9ba4"/></linearGradient></defs>
    <rect class="lc-foot" x="22" y="304" width="26" height="11" rx="2"/><rect class="lc-foot" x="164" y="304" width="26" height="11" rx="2"/><rect x="6" y="4" width="200" height="302" rx="6" fill="url(#lc-steel)"/><path class="lc-edge" d="M12 5.500H200"/>
    <rect class="lc-head" x="18" y="14" width="176" height="52" rx="3"/><rect class="lc-lcd" x="25" y="22" width="106" height="36" rx="2"/>${tx.map((s, i) => `<text class="lc-tx t${i}" x="31" y="44">${s}</text>`).join('')}
    <rect class="lc-rd" x="139" y="22" width="48" height="36" rx="3"/><path class="lc-wave" d="M156 35q5 5 0 10M162 31q9 9 0 18M168 27q13 13 0 26"/>${[0, 1, 2, 3, 4, 5].map(door).join('')}
    <g class="lc-card"><g transform="rotate(-9 172 56)"><rect x="154" y="42" width="38" height="26" rx="3"/><path d="M160 50h9M160 60h22"/></g></g></svg>`;
}
const WAITING = ['cabinet-01', 'waiting for card…', 'wait', 0];
function loanBlock() {
  const s = LOAN[0],
    words = lang === 'en' ? s.en : s.vi;
  return `<div class="loan"><div class="loan-cab lc" id="loan-cab" data-parity="flow-stage" data-st="0" aria-hidden="true">${cabinetArt()}</div>
    <div class="loan-side"><ol class="loan-steps" id="loan-steps">${LOAN.map((s, i) => `<li${i === 0 ? ' class="on"' : ''}><button type="button"${i === 0 ? ' aria-current="step"' : ''}>${esc(lang === 'en' ? s.en[0] : s.vi[0])}</button></li>`).join('')}</ol><div class="loan-cap" data-parity="flow-caption" aria-live="polite"><b id="loan-h">${esc(words[0])}</b><p id="loan-p">${esc(words[1])}</p></div><div class="loan-ctl"><button class="btn" type="button" id="loan-prev" disabled>${t('pBack')}</button><button class="btn primary" type="button" id="loan-next" data-parity="flow-next">${esc(lang === 'en' ? s.btn[0] : s.btn[1])}</button><button class="btn" type="button" id="loan-play">${tr('Play it all', 'Chạy hết')}</button></div>
    <details class="lk-log loan-log"><summary>${t('xShowLog')}</summary><header><span>${t('xLog')}</span><small>${t('xIllus')}</small></header><div role="log" aria-live="polite"><ol id="log" data-parity="flow-log">${idleLines([WAITING])}</ol></div></details></div></div>`;
}
function initLoan() {
  const cab = $('#loan-cab');
  if (!cab) return;
  let st = 0,
    timer = null;
  clockMs = Date.now();
  logQ = Promise.resolve();
  const waitLine = () => play([WAITING], 0);
  const draw = () => {
    const s = LOAN[st];
    logMax = st;
    $('#loan-h').textContent = lang === 'en' ? s.en[0] : s.vi[0];
    $('#loan-p').textContent = lang === 'en' ? s.en[1] : s.vi[1];
    $('#loan-next').textContent = lang === 'en' ? s.btn[0] : s.btn[1];
    $('#loan-prev').disabled = st === 0;
    $$('#loan-steps li').forEach((li, i) => {
      li.classList.toggle('on', i === st);
      li.classList.toggle('done', i < st);
      if (i === st) li.firstElementChild.setAttribute('aria-current', 'step');
      else li.firstElementChild.removeAttribute('aria-current');
    });
    cab.dataset.st = st;
  };
  /* one way for the buttons, the steps and the playing: the log holds the lines of every step up to the one shown */
  const go = (to) => {
    const from = st;
    st = to;
    if (to < from) logRewind(to + 1);
    draw();
    for (let i = from + 1; i <= to; i++) play(LOAN[i].log, i);
  };
  const restart = () => {
    st = 0;
    logRewind(0);
    $('#log').innerHTML = '';
    draw();
    waitLine();
  };
  const next = () => (st === LOAN.length - 1 ? restart() : go(st + 1));
  const stop = () => {
    clearInterval(timer);
    timer = null;
    $('#loan-play').textContent = tr('Play it all', 'Chạy hết');
  };
  $$('#loan-steps button').forEach((button, i) => {
    button.onclick = () => {
      stop();
      go(i);
    };
  });
  $('#loan-next').onclick = () => {
    stop();
    next();
  };
  $('#loan-prev').onclick = () => {
    stop();
    if (st > 0) go(st - 1);
  };
  $('#loan-play').onclick = () => {
    if (timer) return stop();
    if (st === LOAN.length - 1) restart();
    $('#loan-play').textContent = tr('Pause', 'Dừng');
    timer = setInterval(
      () => {
        if (!cab.isConnected) return clearInterval(timer);
        go(st + 1);
        if (st === LOAN.length - 1) stop();
      },
      reduce ? 700 : 1700,
    );
  };
  followLog();
  draw();
  $('#log').innerHTML = '';
  waitLine();
  return () => {
    clearInterval(timer);
    logDrop();
  };
}
/* a log that was shut could not scroll: on opening it starts at its last line */
function followLog() {
  const box = $('.loan-log'),
    ol = $('#log');
  if (box && ol)
    box.ontoggle = () => {
      if (box.open) ol.scrollTop = ol.scrollHeight;
    };
}
let clockMs = 0,
  logQ = Promise.resolve(),
  logMax = 99,
  logGen = 0,
  logKeep = 0;
/* forget the lines of this step and later ones, also those still waiting to be written */
function logRewind(step) {
  logGen++;
  logKeep = step;
  $$('#log li').forEach((li) => {
    if (+li.dataset.step >= step) li.remove();
  });
}
/* the page is left: no line that still waits is written, and its timer ends */
function logDrop() {
  logGen++;
  logKeep = -1;
}
/* simulated clock: each batch starts at the real time, then advances only by the message latencies */
const stamp = () => {
  const d = new Date(clockMs);
  return d.toLocaleTimeString('en-GB') + '.' + String(d.getMilliseconds()).padStart(3, '0');
};
function logLine(who, msg, cls = '', step = -1, at = null) {
  const ol = $('#log');
  if (!ol || step > logMax || (at && at !== ol)) return; /* a page left behind stops writing */
  const li = document.createElement('li');
  if (cls) li.className = cls;
  li.dataset.step = step;
  li.innerHTML = `<span class="t" data-parity="log-time"></span><span class="who"></span><span class="msg"></span>`;
  li.children[0].textContent = stamp();
  li.children[1].textContent = who;
  li.children[2].textContent = msg;
  /* a reader who scrolled up to an earlier line is left there */
  const atEnd = ol.scrollHeight - ol.scrollTop - ol.clientHeight < 8;
  ol.appendChild(li);
  while (ol.children.length > 60) ol.firstChild.remove();
  if (atEnd) ol.scrollTop = ol.scrollHeight;
}
function play(lines, step = -1) {
  const at = $('#log'),
    gen = logGen;
  logQ = logQ.then(
    () =>
      new Promise((done) => {
        let i = 0;
        clockMs = Math.max(clockMs, Date.now());
        const next = () => {
          if (i >= lines.length || (gen !== logGen && step >= logKeep)) return done();
          const [who, msg, cls, ms] = lines[i++];
          clockMs += ms || 0;
          logLine(who, msg, cls, step, at);
          setTimeout(next, reduce ? 0 : 170);
        };
        next();
      }),
  );
  return logQ;
}
export { flowBlock, initFlow, loanBlock, initLoan };
