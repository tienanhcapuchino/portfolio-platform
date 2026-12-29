'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { FIRST_OUT, WALL_NAMES, type WallKind } from '@/components/home/wall';
import type { Locale } from '@/lib/config';

const text = (locale: Locale, en: string, vi: string) => (locale === 'en' ? en : vi);
const pad = (n: number) => String(n).padStart(2, '0');

/** The five stops of a loan through the back end; each shows what happened there (an illustration with example ids). */
function runNames(locale: Locale): readonly string[] {
  return [
    text(locale, 'Card reader', 'Đầu đọc thẻ'),
    'MQTT broker',
    text(locale, 'Lending rules', 'Quy định mượn'),
    text(locale, 'Cabinet door', 'Cửa tủ'),
    text(locale, 'App and web', 'App và web'),
  ];
}

function runValues(locale: Locale, kind: 'out' | 'in', i: number): readonly string[] {
  const d = pad((i % 6) + 1);
  const read = text(locale, 'reads the card', 'nhận thẻ');
  const passed = text(locale, 'passes it on', 'chuyển tin');
  return kind === 'out'
    ? [
        read,
        passed,
        text(locale, 'loan allowed', 'được mượn'),
        text(locale, `opens door ${d}`, `mở cửa ${d}`),
        text(locale, 'shows the loan', 'hiện lượt mượn'),
      ]
    : [
        read,
        passed,
        text(locale, 'loan closed', 'xong lượt mượn'),
        text(locale, `locks door ${d}`, `khóa cửa ${d}`),
        text(locale, 'tool is back', 'món đã về'),
      ];
}

/** How long the loan stays at a stop before it moves on: long enough to read the words of that stop. */
export const RUN_STEP_MS = 800;

/** How many tools hang on the board. */
const TOOLS = 30;

/** The line under the board: how many tools are in place and what is out. */
function wallCaption(locale: Locale, total: number, count: number, kind: WallKind): string {
  if (count === 0) {
    return text(
      locale,
      `${total} of ${total} in place. Nothing out on loan.`,
      `Đủ ${total}/${total} món. Không món nào đang được mượn.`,
    );
  }
  const what =
    count === 1
      ? text(locale, WALL_NAMES[kind][0], WALL_NAMES[kind][1])
      : text(locale, `${count} tools`, `${count} món`);
  return text(
    locale,
    `${total - count} of ${total} in place. Out on loan: ${what}.`,
    `${total - count}/${total} món đúng chỗ. Đang cho mượn: ${what}.`,
  );
}

export interface HeroStageProps {
  readonly locale: Locale;
  /** The left column (`hz-t`): who, the statement, the lead and the actions. It comes from the server. */
  readonly intro: ReactNode;
  /** The tool board (`toolWallSvg`), drawn on the server: its drawing code then stays out of the script of the page. */
  readonly wall: string;
}

/**
 * The hero of the prototype v7: the left column, the tool board and, under both, the caption with its two buttons and the line
 * that shows one loan going through the back end. The line stands at its end, as the server wrote it, until the visitor takes or
 * returns a tool; that loan then travels through the five stops. With reduced motion the line jumps to its end.
 */
export function HeroStage({ locale, intro, wall }: HeroStageProps) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = root.current;
    if (!section) {
      return undefined;
    }
    const svg = section.querySelector<SVGSVGElement>('.w-svg');
    const box = section.querySelector<HTMLElement>('#hz-line');
    const caption = section.querySelector<HTMLElement>('#w-cap');
    const borrow = section.querySelector<HTMLButtonElement>('#w-borrow');
    const giveBack = section.querySelector<HTMLButtonElement>('#w-return');
    if (!svg || !box || !caption || !borrow || !giveBack) {
      return undefined;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tools = [...svg.querySelectorAll<SVGGElement>('.tl')];
    const items = [...box.querySelectorAll<HTMLElement>('li')];
    const out = new Set<number>([FIRST_OUT]);
    let timers: number[] = [];

    const set = (at: number) => {
      box.style.setProperty('--at', String(at));
      items.forEach((item, k) => {
        item.classList.toggle('on', k <= at);
        item.classList.toggle('cur', k === at);
      });
    };
    const run = (kind: 'out' | 'in', i: number) => {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
      const values = runValues(locale, kind, i);
      items.forEach((item, k) => {
        const span = item.querySelector('span');
        if (span) {
          span.textContent = values[k] ?? '';
        }
      });
      if (reduce) {
        set(4);
        return;
      }
      box.classList.add('jump');
      set(0);
      void box.offsetWidth;
      box.classList.remove('jump');
      [1, 2, 3, 4].forEach((n) => timers.push(window.setTimeout(() => set(n), n * RUN_STEP_MS)));
    };
    const draw = () => {
      tools.forEach((g) => g.classList.toggle('out', out.has(Number(g.dataset.i))));
      const count = out.size;
      const last = [...out].pop();
      const kind = (last === undefined ? 'wr' : (tools[last]?.dataset.k ?? 'wr')) as WallKind;
      caption.textContent = wallCaption(locale, tools.length, count, kind);
      giveBack.hidden = count === 0;
      giveBack.textContent =
        count > 1 ? text(locale, 'Return all', 'Trả hết') : text(locale, 'Return it', 'Trả lại');
    };

    const handlers: [Element, () => void][] = [];
    tools.forEach((g, k) => {
      g.style.setProperty('--k', String(k));
      const onClick = () => {
        const i = Number(g.dataset.i);
        const back = out.has(i);
        if (back) {
          out.delete(i);
        } else {
          out.add(i);
        }
        draw();
        run(back ? 'in' : 'out', i);
      };
      g.addEventListener('click', onClick);
      handlers.push([g, onClick]);
    });
    borrow.onclick = () => {
      const free = tools.filter((g) => !out.has(Number(g.dataset.i)));
      if (free.length === 0) {
        return;
      }
      const pick = free[Math.floor(Math.random() * free.length)];
      const i = Number(pick?.dataset.i);
      out.add(i);
      draw();
      run('out', i);
    };
    giveBack.onclick = () => {
      const i = [...out].pop() ?? 0;
      out.clear();
      draw();
      run('in', i);
    };
    draw();
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      handlers.forEach(([element, handler]) => element.removeEventListener('click', handler));
      borrow.onclick = null;
      giveBack.onclick = null;
    };
  }, [locale]);

  const names = runNames(locale);
  const first = runValues(locale, 'out', FIRST_OUT);
  return (
    <section
      ref={root}
      className="hz dk"
      aria-labelledby="h-top"
      data-parity="hero"
      data-testid="hero"
    >
      <div className="wrap hz-g">
        {intro}
        <div className="hz-b" data-parity="toolwall" dangerouslySetInnerHTML={{ __html: wall }} />
      </div>
      <div className="wrap hz-run" data-parity="hero-run">
        <div className="hz-cap" data-parity="wall-caption">
          <p>
            <b id="w-cap" aria-live="polite">
              {wallCaption(locale, TOOLS, 1, 'wr')}
            </b>
            <small>
              {text(
                locale,
                'Take a tool and watch the loan go through. Illustration, example IDs.',
                'Lấy một món để xem lượt mượn chạy qua hệ thống. Minh họa, mã là ví dụ.',
              )}
            </small>
          </p>
          <span className="w-btns">
            <button type="button" id="w-borrow" data-parity="wall-borrow">
              {text(locale, 'Borrow one', 'Mượn một món')}
            </button>
            <button type="button" id="w-return" data-parity="wall-return">
              {text(locale, 'Return it', 'Trả lại')}
            </button>
          </span>
        </div>
        <h2 id="h-run">
          {text(
            locale,
            'What happens when someone borrows a tool?',
            'Khi có người mượn một món, chuyện gì xảy ra?',
          )}
        </h2>
        <div className="hz-line" id="hz-line" aria-hidden="true" style={{ ['--at' as string]: 4 }}>
          <p className="hz-me">{text(locale, 'My back end', 'Back end của tôi')}</p>
          <i className="hz-pk" />
          <ol>
            {names.map((name, k) => (
              <li key={name} className={k === names.length - 1 ? 'on cur' : 'on'}>
                <b>{name}</b>
                <span>{first[k]}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
