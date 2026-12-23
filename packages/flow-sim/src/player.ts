import type { FlowLogLine, FlowModel } from './model';
import type { FlowText } from './text';

export interface PlayerState {
  /** The step the token is on. */
  readonly step: number;
  /** The keys of the fault switches that are on. */
  readonly on: readonly string[];
  /** Events that could not go on and are waiting. */
  readonly held: number;
  /** The next step is blocked by a fault: the token stays where it is. */
  readonly stalled: boolean;
  readonly log: readonly FlowLogLine[];
}

export type PlayerAction =
  | { readonly type: 'next' }
  | { readonly type: 'prev' }
  | { readonly type: 'restart' }
  | { readonly type: 'toggle'; readonly key: string };

export function initialState(model: FlowModel, on: readonly string[] = []): PlayerState {
  return { step: 0, on, held: 0, stalled: false, log: model.steps[0]?.log ?? [] };
}

/** The actors that a fault switch that is on takes down. */
export function downActors(model: FlowModel, state: PlayerState): ReadonlySet<string> {
  const down = new Set<string>();
  for (const toggle of model.toggles) {
    if (state.on.includes(toggle.key)) {
      for (const actor of toggle.affects) {
        down.add(actor);
      }
    }
  }
  return down;
}

/** The player is a pure function of the scenario, the state and one action: every step of it is testable without a screen. */
export function reduce(
  model: FlowModel,
  state: PlayerState,
  action: PlayerAction,
  text: FlowText,
): PlayerState {
  const last = model.steps.length - 1;
  switch (action.type) {
    case 'restart':
      return initialState(model, state.on);
    case 'prev':
      if (state.stalled) {
        return { ...state, stalled: false };
      }
      return state.step > 0 ? { ...state, step: state.step - 1 } : state;
    case 'toggle': {
      const turnedOn = !state.on.includes(action.key);
      const on = turnedOn
        ? [...state.on, action.key]
        : state.on.filter((key) => key !== action.key);
      if (turnedOn || state.held === 0) {
        return { ...state, on };
      }
      const source = model.steps[state.step]?.actor ?? action.key;
      return {
        ...state,
        on,
        held: 0,
        stalled: false,
        log: [
          ...state.log,
          {
            source: model.actors[source] ?? source,
            message: text.recoveredLine(state.held),
            status: 'ok',
            ms: null,
          },
        ],
      };
    }
    case 'next': {
      if (state.step === last && !state.stalled) {
        return initialState(model, state.on);
      }
      const target = model.steps[state.step + 1];
      if (!target) {
        return state;
      }
      const blocked = downActors(model, state).has(target.actor);
      if (blocked) {
        const held = state.held + 1;
        return {
          ...state,
          stalled: true,
          held,
          log: [
            ...state.log,
            {
              source: model.actors[target.actor] ?? target.actor,
              message: text.heldLine,
              status: 'warn',
              ms: null,
            },
          ],
        };
      }
      return {
        ...state,
        step: state.step + 1,
        stalled: false,
        log: [...state.log, ...target.log],
      };
    }
  }
}

/** The caption under the stage: the step, or the fault that holds it. */
export function captionOf(
  model: FlowModel,
  state: PlayerState,
  text: FlowText,
): { readonly title: string; readonly text: string } {
  const step = model.steps[state.step]!;
  if (state.stalled) {
    const next = model.steps[state.step + 1];
    const actor = next ? (model.actors[next.actor] ?? next.actor) : step.actor;
    return { title: text.stalledTitle(actor), text: text.stalledText(state.held) };
  }
  return { title: step.title, text: step.text };
}
