'use client';

import { createElement, useMemo, useState } from 'react';
import {
  buildToolWall,
  INITIAL_OUT,
  pickTool,
  TOOL_KINDS,
  WALL_HEIGHT,
  WALL_WIDTH,
  type ToolKind,
  type ToolPart,
} from '@/components/pages/tool-wall-data';

export interface ToolWallMessages {
  /** `{total}` is the number of tools. */
  readonly label: string;
  /** `{inPlace}`, `{total}`, `{what}`. */
  readonly one: string;
  /** `{inPlace}`, `{total}`, `{count}`. */
  readonly many: string;
  /** `{total}`. */
  readonly none: string;
  readonly borrow: string;
  readonly giveBack: string;
  readonly giveAllBack: string;
  /** The name of each kind of tool, with its article, as the caption says it ("a wrench"). */
  readonly tools: Readonly<Record<ToolKind, string>>;
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );

function PartShape({ part, className }: { readonly part: ToolPart; readonly className: string }) {
  return createElement(part.tag, { ...part.attrs, className });
}

/**
 * The tool board of the hero: 30 tools, one of them out on loan. "Borrow one" takes a random tool off the board,
 * "Return it" puts every tool back, and the caption (a polite live region) says what is out. Clicking a tool does
 * the same as the buttons, for those who use a mouse; the buttons are the way for everyone else. The movement is a CSS
 * transition that `prefers-reduced-motion` switches off.
 */
export function ToolWall({ messages }: { readonly messages: ToolWallMessages }) {
  const tools = useMemo(() => buildToolWall(), []);
  const [out, setOut] = useState<readonly number[]>([INITIAL_OUT]);
  const total = tools.length;
  const inPlace = total - out.length;

  const borrow = () => {
    const picked = pickTool(tools.filter((tool) => !out.includes(tool.index)));
    if (picked) {
      setOut([...out, picked.index]);
    }
  };
  const toggle = (index: number) =>
    setOut((current) =>
      current.includes(index) ? current.filter((item) => item !== index) : [...current, index],
    );

  const last = out.length > 0 ? tools[out[out.length - 1]] : null;
  const caption =
    out.length === 0
      ? fill(messages.none, { total })
      : out.length === 1 && last
        ? fill(messages.one, { inPlace, total, what: messages.tools[last.kind] })
        : fill(messages.many, { inPlace, total, count: out.length });
  const known = new Set<ToolKind>(TOOL_KINDS);

  return (
    <figure className="wall" data-testid="tool-wall">
      <svg
        className="wall-svg"
        viewBox={`0 0 ${WALL_WIDTH} ${WALL_HEIGHT}`}
        role="img"
        aria-label={fill(messages.label, { total })}
      >
        <rect className="wall-board" x="0" y="0" width={WALL_WIDTH} height={WALL_HEIGHT} rx="10" />
        {tools.map((tool) =>
          known.has(tool.kind) ? (
            <g
              key={tool.index}
              className={out.includes(tool.index) ? 'tool tool-out' : 'tool'}
              data-tool={tool.index}
              data-kind={tool.kind}
              onClick={() => toggle(tool.index)}
            >
              <g className="tool-shadow">
                {tool.parts.map((part, number) => (
                  <PartShape
                    key={number}
                    part={part}
                    className={part.role === 'n' ? 'sp nb' : 'sp'}
                  />
                ))}
              </g>
              <g className="tool-body">
                {tool.parts.map((part, number) => (
                  <PartShape
                    key={number}
                    part={part}
                    className={part.role === 'n' ? 'mp nb' : part.role === 'h' ? 'hp' : 'mp'}
                  />
                ))}
              </g>
            </g>
          ) : null,
        )}
      </svg>
      <figcaption>
        <span aria-live="polite" data-testid="wall-caption">
          {caption}
        </span>
        <span className="wall-buttons">
          <button type="button" onClick={borrow} disabled={inPlace === 0} data-testid="wall-borrow">
            {messages.borrow}
          </button>
          {out.length > 0 ? (
            <button type="button" onClick={() => setOut([])} data-testid="wall-return">
              {out.length > 1 ? messages.giveAllBack : messages.giveBack}
            </button>
          ) : null}
        </span>
      </figcaption>
    </figure>
  );
}
