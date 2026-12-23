import type { FlowScenario } from '@portfolio/api-client';
import { RENDERER_IDS, actorsOf, togglesOf } from '@portfolio/flow-sim';
import { factsOf, factsRequest } from '@/features/content/projectFacts';
import { project as base } from './fakeContent';
import {
  DEFAULT_TOGGLE_LABELS,
  blankStep,
  flowDraftOf,
  flowRequest,
  newFlowDraft,
  withRenderer,
} from '@/features/content/flowDraft';

const scenario: FlowScenario = {
  version: 1,
  renderer: 'camera-db',
  title: { en: 'Event', vi: 'Sự kiện' },
  actors: [
    { key: 'gateway', label: { en: 'Gateway', vi: 'Cổng' } },
    { key: 'postgres', label: { en: 'postgres', vi: 'postgres' } },
  ],
  steps: [
    {
      actor: 'gateway',
      title: { en: 'In', vi: 'Vào' },
      text: { en: 'It arrives.', vi: 'Nó tới.' },
      log: [{ source: 'gateway', message: 'event 1', status: 'ok', ms: 12 }],
    },
  ],
  toggles: [{ key: 'db-down', label: { en: 'DB down', vi: 'DB sập' }, affects: ['postgres'] }],
  beforeAfter: [
    {
      label: { en: 'Speed', vi: 'Tốc độ' },
      before: { en: '24 h', vi: '24 giờ' },
      after: { en: '60 min', vi: '60 phút' },
    },
  ],
  staticCaption: { en: 'Caption', vi: 'Chú thích' },
  coverStep: 0,
};

describe('the draft of a flow scenario (U15)', () => {
  it('turns a stored scenario into a form and back, with nothing lost', () => {
    const draft = flowDraftOf(scenario)!;

    expect(draft.renderer).toBe('camera-db');
    expect(draft.steps[0]!.log[0]).toEqual({
      source: 'gateway',
      message: 'event 1',
      status: 'ok',
      ms: '12',
    });
    expect(flowRequest(draft)).toEqual(scenario);
  });

  it('keeps the cover step, and gives null for one that is no longer a step', () => {
    const draft = flowDraftOf(scenario)!;

    expect(draft.coverStep).toBe('0');
    expect(flowRequest({ ...draft, coverStep: '5' }).coverStep).toBeNull();
    expect(flowRequest({ ...draft, coverStep: '' }).coverStep).toBeNull();
  });

  it('has no draft for nothing, or for a renderer this build does not know', () => {
    expect(flowDraftOf(null)).toBeNull();
    expect(flowDraftOf({ ...scenario, renderer: 'hologram' })).toBeNull();
  });

  it('starts a new draft with one step on the first actor of the first renderer', () => {
    const draft = newFlowDraft();

    expect(draft.renderer).toBe(RENDERER_IDS[0]);
    expect(draft.steps).toHaveLength(1);
    expect(draft.steps[0]!.actor).toBe(actorsOf(draft.renderer)[0]);
  });

  it('leaves out blank actors, log lines and before/after rows, and an empty delay is null', () => {
    const draft = flowDraftOf(scenario)!;
    draft.actorLabels.processor = { vi: '  ', en: '' };
    draft.steps[0]!.log.push(
      { source: 'x', message: '', status: '', ms: '' },
      { source: 'gateway', message: 'm', status: '', ms: 'abc' },
    );
    draft.beforeAfter.push({
      id: 'x',
      label: { vi: '', en: '' },
      before: { vi: '', en: '' },
      after: { vi: '', en: '' },
    });

    const request = flowRequest(draft);

    expect(request.actors).toHaveLength(2);
    expect(request.steps![0]!.log).toEqual([
      { source: 'gateway', message: 'event 1', status: 'ok', ms: 12 },
      { source: 'gateway', message: 'm', status: null, ms: null },
    ]);
    expect(request.beforeAfter).toHaveLength(1);
  });

  it('declares every actor a step, a log line or a switch names, with its key when it has no label', () => {
    const draft = newFlowDraft('camera-db');
    draft.steps[0]!.title = { vi: 'a', en: 'a' };
    draft.toggles.push({ key: 'db-down', label: { vi: '', en: '' }, affects: ['postgres'] });

    const request = flowRequest(draft);

    expect(request.actors!.map((actor) => actor.key).sort()).toEqual(['postgres', 'recorder']);
    expect(request.actors![0]!.label).toEqual({ vi: expect.any(String), en: expect.any(String) });
  });

  it('keeps a stored scenario of an unknown renderer: a save does not clear it', () => {
    expect(
      factsOf({ ...base(1), flowScenario: { ...scenario, renderer: 'hologram' } }),
    ).toMatchObject({
      flow: null,
      flowKept: true,
    });
    expect(
      factsRequest(factsOf({ ...base(1), flowScenario: { ...scenario, renderer: 'hologram' } })),
    ).not.toHaveProperty('clearFlowScenario');
    expect(factsRequest(factsOf(base(1)))).toMatchObject({ clearFlowScenario: true });
  });

  it('gives a fault switch without a label the default text of its kind', () => {
    const draft = flowDraftOf(scenario)!;
    draft.toggles[0]!.label = { vi: '', en: '' };

    expect(flowRequest(draft).toggles![0]!.label).toEqual(DEFAULT_TOGGLE_LABELS['db-down']);
  });

  it('moves steps and switches to what another renderer knows', () => {
    const draft = flowDraftOf(scenario)!;
    draft.steps.push(blankStep('postgres'));

    const moved = withRenderer(draft, 'conveyor');

    expect(moved.renderer).toBe('conveyor');
    expect(moved.steps.map((step) => step.actor)).toEqual(['erp', 'erp']);
    expect(moved.toggles).toEqual([]);
    expect(Object.keys(moved.actorLabels)).toEqual([]);
    expect(togglesOf('conveyor')).toEqual(['server-down']);
  });
});
