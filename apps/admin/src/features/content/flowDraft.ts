import type { FlowScenario } from '@portfolio/api-client';
import { LIMITS, RENDERER_IDS, actorsOf, isRenderer, togglesOf } from '@portfolio/flow-sim';
import type { RendererId } from '@portfolio/flow-sim';
import { localizedBody, localizedOf } from './limits';

type L = { vi: string; en: string };

export const LOG_STATUSES = ['', 'ok', 'warn', 'bad'] as const;
export type LogStatusDraft = (typeof LOG_STATUSES)[number];

export interface LogDraft {
  source: string;
  message: string;
  status: LogStatusDraft;
  /** The delay as the owner types it; a whole number of milliseconds or empty. */
  ms: string;
}

export interface StepDraft {
  id: string;
  actor: string;
  title: L;
  text: L;
  log: LogDraft[];
}

export interface ToggleDraft {
  key: string;
  label: L;
  affects: string[];
}

export interface BeforeAfterDraft {
  id: string;
  label: L;
  before: L;
  after: L;
}

/** What the form holds of a flow scenario: every text as the owner types it, nothing is dropped until a save. */
export interface FlowDraft {
  renderer: RendererId;
  title: L;
  actorLabels: Record<string, L>;
  steps: StepDraft[];
  toggles: ToggleDraft[];
  beforeAfter: BeforeAfterDraft[];
  staticCaption: L;
  /** The step whose picture is the still figure, as an index counted from 0; empty is the last step. */
  coverStep: string;
}

export { RENDERER_IDS, LIMITS as FLOW_LIMITS, actorsOf, togglesOf };

let counter = 0;
const nextId = (prefix: string) => `${prefix}-${(counter += 1)}`;

const empty = (): L => ({ vi: '', en: '' });

export const blankLog = (source = ''): LogDraft => ({ source, message: '', status: '', ms: '' });

export const blankStep = (actor: string): StepDraft => ({
  id: nextId('step'),
  actor,
  title: empty(),
  text: empty(),
  log: [],
});

export const blankBeforeAfter = (): BeforeAfterDraft => ({
  id: nextId('ba'),
  label: empty(),
  before: empty(),
  after: empty(),
});

/** The label a fault switch has until the owner writes one. */
export const DEFAULT_TOGGLE_LABELS: Readonly<Record<string, L>> = {
  'db-down': { en: 'Database down', vi: 'Database đang sập' },
  'server-down': { en: 'Server down', vi: 'Server đang sập' },
  'queue-down': { en: 'Queue down', vi: 'Hàng đợi đang sập' },
  'api-down': { en: 'API down', vi: 'API đang sập' },
};

export function newFlowDraft(renderer: RendererId = RENDERER_IDS[0]!): FlowDraft {
  return {
    renderer,
    title: empty(),
    actorLabels: {},
    steps: [blankStep(actorsOf(renderer)[0]!)],
    toggles: [],
    beforeAfter: [],
    staticCaption: empty(),
    coverStep: '',
  };
}

/** Another renderer: the steps and switches that name something it does not know are moved to what it knows. */
export function withRenderer(draft: FlowDraft, renderer: RendererId): FlowDraft {
  const actors = actorsOf(renderer);
  const allowed = togglesOf(renderer);
  return {
    ...draft,
    renderer,
    actorLabels: Object.fromEntries(
      Object.entries(draft.actorLabels).filter(([key]) => actors.includes(key)),
    ),
    steps: draft.steps.map((step) => ({
      ...step,
      actor: actors.includes(step.actor) ? step.actor : actors[0]!,
      log: step.log.map((line) => ({
        ...line,
        source: actors.includes(line.source) ? line.source : '',
      })),
    })),
    toggles: draft.toggles
      .filter((toggle) => allowed.includes(toggle.key))
      .map((toggle) => ({
        ...toggle,
        affects: toggle.affects.filter((key) => actors.includes(key)),
      })),
  };
}

export function flowDraftOf(scenario: FlowScenario | null | undefined): FlowDraft | null {
  if (!scenario || !isRenderer(scenario.renderer)) {
    return null;
  }
  return {
    renderer: scenario.renderer,
    title: localizedOf(scenario.title),
    actorLabels: Object.fromEntries(
      (scenario.actors ?? []).flatMap((actor) =>
        actor.key ? [[actor.key, localizedOf(actor.label)] as const] : [],
      ),
    ),
    steps: (scenario.steps ?? []).map((step) => ({
      id: nextId('step'),
      actor: step.actor ?? '',
      title: localizedOf(step.title),
      text: localizedOf(step.text),
      log: (step.log ?? []).map((line) => ({
        source: line.source ?? '',
        message: line.message ?? '',
        status: (LOG_STATUSES as readonly string[]).includes(line.status ?? '')
          ? ((line.status ?? '') as LogStatusDraft)
          : '',
        ms: line.ms == null ? '' : String(line.ms),
      })),
    })),
    toggles: (scenario.toggles ?? []).map((toggle) => ({
      key: toggle.key ?? '',
      label: localizedOf(toggle.label),
      affects: [...(toggle.affects ?? [])],
    })),
    beforeAfter: (scenario.beforeAfter ?? []).map((row) => ({
      id: nextId('ba'),
      label: localizedOf(row.label),
      before: localizedOf(row.before),
      after: localizedOf(row.after),
    })),
    staticCaption: localizedOf(scenario.staticCaption),
    coverStep:
      typeof scenario.coverStep === 'number' && scenario.coverStep >= 0
        ? String(scenario.coverStep)
        : '',
  };
}

const filled = (text: L) => text.vi.trim() !== '' || text.en.trim() !== '';

/** The scenario of a save: a blank row, label or line is left out, so an empty form field is "nothing". */
export function flowRequest(draft: FlowDraft): FlowScenario {
  const known = actorsOf(draft.renderer);
  const referenced = new Set<string>([
    ...draft.steps.flatMap((step) => [
      step.actor,
      ...step.log.filter((line) => line.message.trim() !== '').map((line) => line.source),
    ]),
    ...draft.toggles.flatMap((toggle) => toggle.affects),
  ]);
  return {
    version: 1,
    renderer: draft.renderer,
    title: localizedBody(draft.title),
    // The API wants every actor that a step, a log line or a switch names to be declared: the typed label, else the key.
    actors: known
      .filter((key) => referenced.has(key) || filled(draft.actorLabels[key] ?? empty()))
      .map((key) => ({
        key,
        label: localizedBody(
          draft.actorLabels[key] && filled(draft.actorLabels[key]!)
            ? draft.actorLabels[key]!
            : { vi: key, en: key },
        ),
      })),
    steps: draft.steps.map((step) => ({
      actor: step.actor,
      title: localizedBody(step.title),
      text: localizedBody(step.text),
      log: step.log
        .filter((line) => known.includes(line.source) && line.message.trim() !== '')
        .map((line) => ({
          source: line.source,
          message: line.message.trim(),
          status: line.status === '' ? null : line.status,
          ms: /^\d+$/.test(line.ms.trim()) ? Number(line.ms.trim()) : null,
        })),
    })),
    toggles: draft.toggles.map((toggle) => ({
      key: toggle.key,
      label: localizedBody(
        filled(toggle.label) ? toggle.label : (DEFAULT_TOGGLE_LABELS[toggle.key] ?? empty()),
      ),
      affects: toggle.affects,
    })),
    beforeAfter: draft.beforeAfter
      .filter((row) => filled(row.label) || filled(row.before) || filled(row.after))
      .map((row) => ({
        label: localizedBody(row.label),
        before: localizedBody(row.before),
        after: localizedBody(row.after),
      })),
    staticCaption: localizedBody(draft.staticCaption),
    // A step that was removed after it was chosen leaves the last step as the picture.
    coverStep:
      /^\d+$/.test(draft.coverStep) && Number(draft.coverStep) < draft.steps.length
        ? Number(draft.coverStep)
        : null,
  };
}
