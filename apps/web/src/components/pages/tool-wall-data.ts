/**
 * The drawing of the tool board of the hero (U15): 30 tools hung in rows, each with its own printed outline (`sh`, the shadow)
 * and its body (`bd`). Fixed in code; nothing here comes from the admin (decision Q4 of the work file).
 *
 * Every shape is plain data (`tag` and attributes), so the component draws it with elements and never with HTML text.
 * A part is `m` (metal), `h` (handle) or `n` (a hole that shows the board through the tool).
 */
export type ToolKind = 'wr' | 'sk' | 'sd' | 'hx' | 'pl' | 'aw' | 'hm' | 'ml';

export interface ToolPart {
  readonly tag: 'rect' | 'circle' | 'polygon' | 'ellipse';
  readonly attrs: Readonly<Record<string, string | number>>;
  readonly role: 'm' | 'h' | 'n';
}

export interface ToolShape {
  readonly kind: ToolKind;
  readonly index: number;
  readonly parts: readonly ToolPart[];
}

export const WALL_WIDTH = 580;
export const WALL_HEIGHT = 660;
export const TOOL_KINDS: readonly ToolKind[] = ['wr', 'sk', 'sd', 'hx', 'pl', 'aw', 'hm', 'ml'];

const round = (value: number) => Math.round(value * 10) / 10;

const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  role: ToolPart['role'],
  rx = 2,
): ToolPart => ({
  tag: 'rect',
  attrs: { x: round(x), y: round(y), width: round(w), height: round(h), rx: round(rx) },
  role,
});
const circle = (cx: number, cy: number, r: number, role: ToolPart['role']): ToolPart => ({
  tag: 'circle',
  attrs: { cx: round(cx), cy: round(cy), r: round(r) },
  role,
});
const polygon = (points: string, role: ToolPart['role']): ToolPart => ({
  tag: 'polygon',
  attrs: { points },
  role,
});
const ellipse = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  role: ToolPart['role'],
): ToolPart => ({
  tag: 'ellipse',
  attrs: { cx: round(cx), cy: round(cy), rx: round(rx), ry: round(ry) },
  role,
});

const column = (index: number) => 52 + index * 66;

export function buildToolWall(): ToolShape[] {
  const tools: ToolShape[] = [];
  const add = (kind: ToolKind, parts: ToolPart[]) => {
    tools.push({ kind, index: tools.length, parts });
  };

  // Combination wrenches, long to short.
  for (let i = 0; i < 8; i += 1) {
    const x = column(i);
    const length = 196 - i * 11;
    const width = 15 - i * 0.9;
    const top = 34;
    const radius = width * 1.15;
    add('wr', [
      rect(x - width / 2, top, width, length, 'm', width / 2),
      circle(x, top, radius, 'm'),
      rect(x - width * 0.42, top - radius - 2, width * 0.84, radius + 2, 'n', 1),
      circle(x, top + length, radius * 0.95, 'm'),
      circle(x, top + length, radius * 0.45, 'n'),
    ]);
  }
  // Sockets.
  for (let i = 0; i < 8; i += 1) {
    const x = column(i);
    const radius = 19 - i * 1.3;
    const cy = 284;
    const half = radius * 0.55;
    const hex = Array.from({ length: 6 }, (_, j) => {
      const angle = (Math.PI / 3) * j + Math.PI / 6;
      return `${(x + half * Math.cos(angle)).toFixed(1)},${(cy + half * Math.sin(angle)).toFixed(1)}`;
    }).join(' ');
    add('sk', [circle(x, cy, radius, 'm'), polygon(hex, 'n')]);
  }
  // Screwdrivers, and two T-handle hex keys at the end.
  for (let i = 0; i < 8; i += 1) {
    const x = column(i);
    const top = 330;
    if (i < 6) {
      const shaft = 64 - i * 5;
      add('sd', [
        rect(x - 2.5, top, 5, shaft, 'm', 1),
        rect(x - 8, top + shaft - 2, 16, 66, 'h', 6),
      ]);
    } else {
      add('hx', [rect(x - 17, top, 34, 9, 'h', 4), rect(x - 3, top + 6, 6, 118, 'm', 2)]);
    }
  }
  // Pliers, an adjustable wrench, a hammer and a mallet.
  const by = 488;
  for (let i = 0; i < 3; i += 1) {
    const x = column(i) + 8;
    const s = 1 - i * 0.12;
    add('pl', [
      ellipse(x, by + 16 * s, 11 * s, 20 * s, 'm'),
      polygon(
        `${round(x - 4)},${round(by + 30 * s)} ${round(x - 26 * s)},${round(by + 150 * s)} ${round(x - 16 * s)},${round(by + 152 * s)} ${round(x + 1)},${round(by + 36 * s)}`,
        'h',
      ),
      polygon(
        `${round(x + 4)},${round(by + 30 * s)} ${round(x + 26 * s)},${round(by + 150 * s)} ${round(x + 16 * s)},${round(by + 152 * s)} ${round(x - 1)},${round(by + 36 * s)}`,
        'h',
      ),
    ]);
  }
  {
    const x = column(4) - 6;
    add('aw', [
      rect(x - 7, by + 22, 14, 130, 'm', 7),
      circle(x, by + 18, 22, 'm'),
      rect(x - 8, by - 6, 16, 22, 'n', 1),
      circle(x, by + 146, 6, 'n'),
    ]);
  }
  {
    const x = column(5) + 14;
    add('hm', [rect(x - 36, by, 72, 20, 'm', 3), rect(x - 6, by + 18, 12, 136, 'h', 5)]);
  }
  {
    const x = column(7) - 4;
    add('ml', [rect(x - 26, by, 52, 30, 'h', 8), rect(x - 5, by + 28, 10, 126, 'm', 4)]);
  }
  return tools;
}

/** The tool that is out on loan when the page loads: the same on the server and in the browser, so nothing differs at hydration. */
export const INITIAL_OUT = 2;

/** A tool of `free` chosen at random; `random` is a number in [0, 1), `Math.random` unless a test gives another. */
export function pickTool<T>(free: readonly T[], random: () => number = Math.random): T | undefined {
  return free.length === 0
    ? undefined
    : free[Math.min(free.length - 1, Math.floor(random() * free.length))];
}
