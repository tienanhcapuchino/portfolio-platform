'use client';

import { useEffect, useReducer, useRef, useState } from 'react';
import type { FlowLocale, FlowModel } from './model';
import {
  captionOf,
  downActors,
  initialState,
  reduce,
  type PlayerAction,
  type PlayerState,
} from './player';
import { Scene, TokenShape, tokenPoint, type SceneState } from './scenes';
import { FLOW_TEXT } from './text';

const VIEW = '0 0 640 250';

function sceneState(model: FlowModel, state: PlayerState | null, locale: FlowLocale): SceneState {
  const down = state ? downActors(model, state) : new Set<string>();
  const last = Math.max(1, model.steps.length - 1);
  // The still picture stands on the step the scenario chose for it, the last one by default.
  const index = state ? state.step : (model.coverStep ?? model.steps.length - 1);
  const actor = model.steps[index]?.actor ?? null;
  return {
    locale,
    still: state === null,
    step: index,
    steps: model.steps.length,
    visit: model.steps.slice(0, index).filter((step) => step.actor === actor).length,
    label: (key) => model.actors[key] ?? key,
    active: actor,
    seen: (key) => model.steps.some((step, at) => at <= index && step.actor === key),
    down: (key) => down.has(key),
    progress: index / last,
  };
}

/** The time of the log line at an index: the start plus the milliseconds of every line up to it. */
function clockAt(start: number, log: PlayerState['log'], index: number): string {
  let at = start;
  for (let i = 0; i <= index; i += 1) {
    at += log[i]?.ms ?? 0;
  }
  const d = new Date(at);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}`;
}

/** A picture of the stage that does not move: for a page that shows the flow as a figure, and for the preview of a card. */
export function FlowStill({
  model,
  locale,
  label,
}: {
  readonly model: FlowModel;
  readonly locale: FlowLocale;
  /** The text that names the picture; the caption or the title of the scenario by default. */
  readonly label?: string;
}) {
  const text = FLOW_TEXT[locale];
  return (
    <svg
      className={`stg stg-${model.renderer} still`}
      viewBox={VIEW}
      role="img"
      aria-label={label ?? model.staticCaption ?? text.stage(model.title ?? model.renderer)}
      data-testid="flow-still"
    >
      <Scene renderer={model.renderer} state={sceneState(model, null, locale)} />
    </svg>
  );
}

/** The simulation: a stage with a token, the caption of the step, the buttons, the fault switches and the log. */
export function FlowPlayer({
  model,
  locale,
}: {
  readonly model: FlowModel;
  readonly locale: FlowLocale;
}) {
  const text = FLOW_TEXT[locale];
  const [state, dispatch] = useReducer(
    (current: PlayerState, action: PlayerAction) => reduce(model, current, action, text),
    model,
    (initial) => initialState(initial),
  );
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const logRef = useRef<HTMLOListElement>(null);
  // The log shows a clock that starts when the page does and moves on by the milliseconds of each line, as a real log would.
  // The clock is read after the page is mounted: the server and the first render of the client then draw the same HTML.
  const [startedAt, setStartedAt] = useState<number | null>(null);
  useEffect(() => setStartedAt(Date.now()), []);
  const last = model.steps.length - 1;
  const atEnd = state.step === last;

  useEffect(() => {
    setReduced(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  }, []);

  useEffect(() => {
    if (!playing) {
      return undefined;
    }
    const timer = setInterval(() => dispatch({ type: 'next' }), reduced ? 700 : 1700);
    return () => clearInterval(timer);
  }, [playing, reduced]);

  useEffect(() => {
    if (playing && (state.stalled || atEnd)) {
      setPlaying(false);
    }
  }, [playing, state.stalled, atEnd]);

  useEffect(() => {
    const list = logRef.current;
    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }, [state.log.length]);

  const step = model.steps[state.step]!;
  const caption = captionOf(model, state, text);
  const [x, y] = tokenPoint(model.renderer, step.actor, state.step, model.steps.length);
  const title = model.title ?? model.renderer;

  const play = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (atEnd && !state.stalled) {
      dispatch({ type: 'restart' });
    }
    setPlaying(true);
  };

  const logPanel = (
    <div className="flow-log">
      <header>
        <span>{text.log}</span>
        <small>{text.illustration}</small>
      </header>
      <ol ref={logRef} role="log" aria-live="polite" data-testid="flow-log">
        {state.log.map((line, index) => (
          <li key={index} data-status={line.status ?? undefined}>
            <span className="t">
              {startedAt === null ? '' : clockAt(startedAt, state.log, index)}
            </span>
            <span className="src">{line.source}</span>
            <span className="msg">{line.message}</span>
          </li>
        ))}
      </ol>
    </div>
  );

  if (model.renderer === 'cabinet-stepper') {
    return (
      <div className="flow flow-loan" data-testid="flow-player" data-renderer={model.renderer}>
        <div className="loan">
          <div
            className={`loan-cab st-${state.step}`}
            data-st={state.step}
            role="img"
            aria-label={text.stage(title)}
            data-testid="flow-stage"
          >
            <div className={`loan-in${step.actor === 'cabinet' ? ' on' : ''}`} data-actor="cabinet">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <i key={i} className={i === 2 ? 'wr' : undefined} />
              ))}
            </div>
            <div className={`loan-door${step.actor === 'door' ? ' on' : ''}`} data-actor="door">
              <span />
            </div>
            <div className={`loan-rd${step.actor === 'reader' ? ' on' : ''}`} data-actor="reader" />
            <div className={`loan-card${step.actor === 'card' ? ' on' : ''}`} data-actor="card" />
            <span
              className="loan-tok"
              data-testid="flow-token"
              style={{ transform: `translateX(${state.step}px)` }}
            />
          </div>
          <div className="loan-side">
            <ol className="loan-steps">
              {model.steps.map((item, index) => (
                <li
                  key={index}
                  className={index === state.step ? 'on' : index < state.step ? 'done' : undefined}
                >
                  {item.title}
                </li>
              ))}
            </ol>
            <div
              className={`loan-cap${step.actor === 'log' ? ' on' : ''}`}
              aria-live="polite"
              data-actor="log"
              data-testid="flow-caption"
            >
              <span className="sr-only">{text.step(state.step + 1, model.steps.length)}</span>
              <b>{caption.title}</b>
              <p>{caption.text}</p>
            </div>
            <div className="flow-ctl">
              <button
                type="button"
                className="fs-btn fs-loan-extra"
                disabled={state.step === 0 && !state.stalled}
                onClick={() => {
                  setPlaying(false);
                  dispatch({ type: 'prev' });
                }}
                data-testid="flow-prev"
              >
                {text.back}
              </button>
              <button
                type="button"
                className="fs-btn fs-btn-primary"
                onClick={() => {
                  setPlaying(false);
                  dispatch({ type: 'next' });
                }}
                data-testid="flow-next"
              >
                {atEnd && !state.stalled ? text.again : text.next}
              </button>
              <button
                type="button"
                className="fs-btn fs-loan-extra"
                onClick={play}
                disabled={state.stalled}
                data-testid="flow-play"
              >
                {playing ? text.pause : text.play}
              </button>
            </div>
            {logPanel}
          </div>
        </div>
        <p className="fine">{text.loanNote}</p>
      </div>
    );
  }

  return (
    <div className="flow" data-testid="flow-player" data-renderer={model.renderer}>
      <div className="flow-stage">
        <svg
          className={`stg stg-${model.renderer} st-${state.step}${state.stalled ? ' stalled' : ''}`}
          viewBox={VIEW}
          role="img"
          aria-label={text.stage(title)}
          data-testid="flow-stage"
        >
          <Scene renderer={model.renderer} state={sceneState(model, state, locale)} />
          {state.held > 0 ? (
            <g
              className="sg-badge"
              data-testid="flow-held"
              transform={`translate(${x} ${Math.max(14, y - 62)})`}
            >
              <rect x={-44} y={-11} width={88} height={22} rx={11} />
              <text textAnchor="middle" y={4}>
                {text.waiting(state.held)}
              </text>
            </g>
          ) : null}
          <g
            className="sg-tok"
            style={{ transform: `translate(${x}px, ${y}px)` }}
            data-testid="flow-token"
          >
            <TokenShape renderer={model.renderer} />
          </g>
        </svg>
      </div>
      <div className="flow-body">
        <div className="flow-cap" aria-live="polite" data-testid="flow-caption">
          <span className="flow-n">{text.step(state.step + 1, model.steps.length)}</span>
          <b>{caption.title}</b>
          <p>{caption.text}</p>
        </div>
        <div className="flow-ctl">
          <button
            type="button"
            className="fs-btn"
            disabled={state.step === 0 && !state.stalled}
            onClick={() => {
              setPlaying(false);
              dispatch({ type: 'prev' });
            }}
            data-testid="flow-prev"
          >
            {text.back}
          </button>
          <button
            type="button"
            className="fs-btn fs-btn-primary"
            onClick={() => {
              setPlaying(false);
              dispatch({ type: 'next' });
            }}
            data-testid="flow-next"
          >
            {atEnd && !state.stalled ? text.again : text.next}
          </button>
          <button
            type="button"
            className="fs-btn"
            onClick={play}
            disabled={state.stalled}
            data-testid="flow-play"
          >
            {playing ? text.pause : text.play}
          </button>
        </div>
        {model.toggles.length > 0 ? (
          <div className="flow-faults" role="group" aria-label={text.faults}>
            {model.toggles.map((toggle) => (
              <label key={toggle.key} className="fs-sw">
                <input
                  type="checkbox"
                  checked={state.on.includes(toggle.key)}
                  onChange={() => dispatch({ type: 'toggle', key: toggle.key })}
                  data-testid={`flow-toggle-${toggle.key}`}
                />
                {toggle.label}
              </label>
            ))}
          </div>
        ) : null}
        {logPanel}
      </div>
    </div>
  );
}

/** What a page shows when a scenario cannot be drawn: its caption, as plain text. */
export function FlowStatic({ caption }: { readonly caption: string }) {
  return (
    <p className="flow-static" data-testid="flow-static">
      {caption}
    </p>
  );
}

/** The "before and after" cards of a project: the old number struck out, the new one in bold. */
export function BeforeAfter({
  rows,
  locale,
}: {
  readonly rows: FlowModel['beforeAfter'];
  readonly locale: FlowLocale;
}) {
  const text = FLOW_TEXT[locale];
  if (rows.length === 0) {
    return null;
  }
  return (
    <div className="fs-how" data-testid="before-after">
      {rows.map((row, index) => (
        <article key={`${index}-${row.label}`}>
          <p className="fs-ba">
            <s>
              <span className="fs-vh">{text.before}</span> {row.before}
            </s>
            <b>
              <span className="fs-vh">{text.now}</span> {row.after}
            </b>
          </p>
          <h3>{row.label}</h3>
        </article>
      ))}
    </div>
  );
}
