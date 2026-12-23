import {
  FLOW_TEXT,
  captionOf,
  downActors,
  initialState,
  parseFlow,
  reduce,
} from '@portfolio/flow-sim';
import { scenarioFor } from './flow-fixtures';

const text = FLOW_TEXT.en;
const model = parseFlow(scenarioFor('camera-db'), 'en')!;
const last = model.steps.length - 1;
const press = (state: ReturnType<typeof initialState>, ...types: ('next' | 'prev' | 'restart')[]) =>
  types.reduce((current, type) => reduce(model, current, { type }, text), state);

describe('the player (U15, AC9)', () => {
  it('starts on the first step, with its log lines', () => {
    const state = initialState(model);

    expect(state).toMatchObject({ step: 0, held: 0, stalled: false, on: [] });
    expect(state.log).toEqual(model.steps[0]!.log);
  });

  it('goes forward one step at a time and adds the log of the step it enters', () => {
    const state = press(initialState(model), 'next', 'next');

    expect(state.step).toBe(2);
    expect(state.log).toHaveLength(3);
  });

  it('goes back without touching the log', () => {
    const forward = press(initialState(model), 'next', 'next');
    const back = press(forward, 'prev');

    expect(back.step).toBe(1);
    expect(back.log).toEqual(forward.log);
    expect(press(initialState(model), 'prev').step).toBe(0);
  });

  it('starts again after the last step, with an empty log but the switches kept', () => {
    let state = reduce(model, initialState(model), { type: 'toggle', key: 'db-down' }, text);
    state = { ...state, step: last };
    const again = press(state, 'next');

    expect(again.step).toBe(0);
    expect(again.on).toEqual(['db-down']);
    expect(again.log).toEqual(model.steps[0]!.log);
  });

  it('holds the event when a fault takes down the actor of the next step, and counts each try', () => {
    const faulty = model.toggles[0]!;
    const blocked = model.steps.findIndex((step) => faulty.affects.includes(step.actor));
    let state = reduce(model, initialState(model), { type: 'toggle', key: faulty.key }, text);
    while (state.step < blocked - 1) {
      state = press(state, 'next');
    }

    state = press(state, 'next');
    expect(state).toMatchObject({ step: blocked - 1, stalled: true, held: 1 });
    expect(state.log.at(-1)).toMatchObject({ status: 'warn', message: text.heldLine });
    expect(captionOf(model, state, text).title).toBe(
      text.stalledTitle(model.actors[faulty.affects[0]!]!),
    );
    expect(captionOf(model, state, text).text).toContain('1 waiting');

    state = press(state, 'next');
    expect(state).toMatchObject({ stalled: true, held: 2 });
    expect(downActors(model, state).has(faulty.affects[0]!)).toBe(true);
  });

  it('lets the held events through, once each, when the fault is switched off', () => {
    const faulty = model.toggles[0]!;
    let state = reduce(model, initialState(model), { type: 'toggle', key: faulty.key }, text);
    state = press(state, 'next', 'next', 'next', 'next');
    const held = state.held;
    expect(held).toBeGreaterThan(0);

    state = reduce(model, state, { type: 'toggle', key: faulty.key }, text);

    expect(state).toMatchObject({ held: 0, stalled: false });
    expect(state.log.at(-1)).toMatchObject({ status: 'ok', message: text.recoveredLine(held) });
    const next = press(state, 'next');
    expect(next.step).toBe(state.step + 1);
  });

  it('shows nothing held when a switch is flipped and no event waits', () => {
    const on = reduce(model, initialState(model), { type: 'toggle', key: 'db-down' }, text);
    const off = reduce(model, on, { type: 'toggle', key: 'db-down' }, text);

    expect(on.on).toEqual(['db-down']);
    expect(off.on).toEqual([]);
    expect(off.log).toEqual(initialState(model).log);
  });

  it('lets Back clear a stall without moving the token', () => {
    const faulty = model.toggles[0]!;
    let state = reduce(model, initialState(model), { type: 'toggle', key: faulty.key }, text);
    state = press(state, 'next', 'next', 'next', 'next');
    const step = state.step;

    state = press(state, 'prev');

    expect(state).toMatchObject({ step, stalled: false });
  });

  it('writes the caption of the step when nothing holds it', () => {
    expect(captionOf(model, press(initialState(model), 'next'), text)).toEqual({
      title: model.steps[1]!.title,
      text: model.steps[1]!.text,
    });
  });
});
