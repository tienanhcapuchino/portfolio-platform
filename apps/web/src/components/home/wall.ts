/**
 * The tool board of the hero, drawn the way the prototype v7 draws it (U15): 30 tools, each with its printed outline (`sh`) and
 * its body (`bd`). The markup is a string built here from fixed numbers; nothing in it comes from the admin or from a visitor,
 * so it is set as HTML by the component. Ported from the prototype function `toolWall`, number for number.
 */
import type { Locale } from '@/lib/config';

type Role = 'm' | 'h' | 'n';
interface Part {
  readonly t: string;
  readonly a: string;
  readonly p: Role;
}

export const WALL_KINDS = ['wr', 'sk', 'sd', 'hx', 'pl', 'aw', 'hm', 'ml'] as const;
export type WallKind = (typeof WALL_KINDS)[number];

export const WALL_NAMES: Record<WallKind, readonly [string, string]> = {
  wr: ['a wrench', 'một cờ lê'],
  sk: ['a socket', 'một đầu khẩu'],
  sd: ['a screwdriver', 'một tua vít'],
  hx: ['a T-handle hex key', 'một lục giác chữ T'],
  pl: ['a pair of pliers', 'một cây kìm'],
  aw: ['an adjustable wrench', 'một mỏ lết'],
  hm: ['a hammer', 'một cây búa'],
  ml: ['a mallet', 'một búa cao su'],
};

const R = (x: number, y: number, w: number, h: number, p: Role, rx = 2): Part => ({
  t: 'rect',
  a: `x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"`,
  p,
});
const C = (cx: number, cy: number, r: number, p: Role): Part => ({
  t: 'circle',
  a: `cx="${cx}" cy="${cy}" r="${r}"`,
  p,
});
const G = (pts: string, p: Role): Part => ({ t: 'polygon', a: `points="${pts}"`, p });

/** The tool that is out when the page opens. */
export const FIRST_OUT = 2;

/** The board as markup. `out` is the tool that is off the board in the first picture, so the script changes nothing when it starts. */
export function toolWallSvg(locale: Locale, out: number): string {
  const label =
    locale === 'en'
      ? 'A shadow board of 30 tools. Each tool has its own outline, so a missing one shows at once.'
      : 'Bảng dụng cụ 30 món. Mỗi món có hình in riêng, thiếu món nào là thấy ngay.';
  const tools: { k: WallKind; i: number; parts: Part[] }[] = [];
  let n = 0;
  const add = (k: WallKind, parts: Part[]) => {
    tools.push({ k, i: n++, parts });
  };
  const col = (i: number) => 52 + i * 66;
  for (let i = 0; i < 8; i++) {
    /* combination wrenches, long to short */
    const x = col(i);
    const L = 196 - i * 11;
    const w = 15 - i * 0.9;
    const top = 34;
    const r = w * 1.15;
    add('wr', [
      R(x - w / 2, top, w, L, 'm', w / 2),
      C(x, top, r, 'm'),
      R(x - w * 0.42, top - r - 2, w * 0.84, r + 2, 'n', 1),
      C(x, top + L, r * 0.95, 'm'),
      C(x, top + L, r * 0.45, 'n'),
    ]);
  }
  for (let i = 0; i < 8; i++) {
    /* sockets */
    const x = col(i);
    const r = 19 - i * 1.3;
    const cy = 284;
    const h = r * 0.55;
    const hex = Array.from({ length: 6 }, (_, j) => {
      const a = (Math.PI / 3) * j + Math.PI / 6;
      return `${(x + h * Math.cos(a)).toFixed(1)},${(cy + h * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
    add('sk', [C(x, cy, r, 'm'), G(hex, 'n')]);
  }
  for (let i = 0; i < 8; i++) {
    /* screwdrivers, two T-handle hex keys at the end */
    const x = col(i);
    const top = 330;
    if (i < 6) {
      const sh = 64 - i * 5;
      add('sd', [R(x - 2.5, top, 5, sh, 'm', 1), R(x - 8, top + sh - 2, 16, 66, 'h', 6)]);
    } else {
      add('hx', [R(x - 17, top, 34, 9, 'h', 4), R(x - 3, top + 6, 6, 118, 'm', 2)]);
    }
  }
  const by = 488; /* pliers, adjustable wrench, hammer, mallet */
  [0, 1, 2].forEach((i) => {
    const x = col(i) + 8;
    const s = 1 - i * 0.12;
    add('pl', [
      {
        t: 'ellipse',
        a: `cx="${x}" cy="${by + 16 * s}" rx="${11 * s}" ry="${20 * s}"`,
        p: 'm',
      },
      G(
        `${x - 4},${by + 30 * s} ${x - 26 * s},${by + 150 * s} ${x - 16 * s},${by + 152 * s} ${x + 1},${by + 36 * s}`,
        'h',
      ),
      G(
        `${x + 4},${by + 30 * s} ${x + 26 * s},${by + 150 * s} ${x + 16 * s},${by + 152 * s} ${x - 1},${by + 36 * s}`,
        'h',
      ),
    ]);
  });
  {
    const x = col(4) - 6;
    add('aw', [
      R(x - 7, by + 22, 14, 130, 'm', 7),
      C(x, by + 18, 22, 'm'),
      R(x - 8, by - 6, 16, 22, 'n', 1),
      C(x, by + 146, 6, 'n'),
    ]);
  }
  {
    const x = col(5) + 14;
    add('hm', [R(x - 36, by, 72, 20, 'm', 3), R(x - 6, by + 18, 12, 136, 'h', 5)]);
  }
  {
    const x = col(7) - 4;
    add('ml', [R(x - 26, by, 52, 30, 'h', 8), R(x - 5, by + 28, 10, 126, 'm', 4)]);
  }
  const shp = (pt: Part, cls: string) =>
    `<${pt.t} ${pt.a} class="${cls}${pt.p === 'n' ? ' nb' : ''}"/>`;
  const body = tools
    .map(
      (tl) =>
        `<g class="tl${tl.i === out ? ' out' : ''}" data-i="${tl.i}" data-k="${tl.k}"><g class="sh">${tl.parts.map((p) => shp(p, 'sp')).join('')}</g><g class="bd"><g class="ds" transform="translate(3.5 5.5)">${tl.parts
          .filter((p) => p.p !== 'n')
          .map((p) => `<${p.t} ${p.a}/>`)
          .join('')}</g>${tl.parts.map((p) => shp(p, p.p === 'h' ? 'hp' : 'mp')).join('')}</g></g>`,
    )
    .join('');
  const screw = (x: number, y: number) =>
    `<g class="tw-screw"><circle cx="${x}" cy="${y}" r="5"/><path d="M${x - 3} ${y - 2}L${x + 3} ${y + 2}"/></g>`;
  const screws = (
    [
      [14, 14],
      [566, 14],
      [14, 646],
      [566, 646],
    ] as const
  )
    .map(([x, y]) => screw(x, y))
    .join('');
  return `<svg class="w-svg" viewBox="0 0 580 660" role="img" aria-label="${label}"><defs><pattern id="tw-peg" width="33" height="33" patternUnits="userSpaceOnUse" x="2.500" y="8"><circle class="tw-hole" cx="16.500" cy="16.500" r="2.600"/><path class="tw-lip" d="M13.900 17.500a2.800 2.800 0 0 0 5.200 0"/></pattern>
    <linearGradient id="tw-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.08"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.2"/></linearGradient>
    <linearGradient id="tw-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e6ebee"/><stop offset="0.5" stop-color="#cdd5db"/><stop offset="1" stop-color="#a7b2ba"/></linearGradient>
    <linearGradient id="tw-grip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#94a2ad"/><stop offset="1" stop-color="#697782"/></linearGradient></defs>
    <rect class="w-board" x="0" y="0" width="580" height="660" rx="6"/><rect width="580" height="660" rx="6" fill="url(#tw-peg)"/>${screws}${body}<rect width="580" height="660" rx="6" fill="url(#tw-light)" pointer-events="none"/></svg>`;
}
