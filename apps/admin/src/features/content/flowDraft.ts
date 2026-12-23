import type { FlowScenario } from '@portfolio/api-client';
import { LIMITS, RENDERER_IDS, isRenderer, scenesOf } from '@portfolio/flow-sim';
import type { RendererId } from '@portfolio/flow-sim';

/**
 * What the form holds of a flow scenario (U15, ADR-0045). The owner edits the words only; the structure (renderer, scene, which
 * parts are lit, the packets) stays as stored, and "advanced" lets the whole JSON be replaced. So the draft is the scenario itself.
 */
export interface FlowDraft {
  scenario: FlowScenario;
}

export { RENDERER_IDS, LIMITS as FLOW_LIMITS, scenesOf };

type L = { vi: string | null; en: string | null };

/** One piece of text of a scenario: where it is, and what it is called in the form. */
export interface TextEntry {
  /** Path from the scenario to the value: to a `{vi, en}` pair, or to a plain string (a log message). */
  path: (string | number)[];
  kind: 'pair' | 'line';
  /** Group of the form: scenario, step, hold, beforeAfter. */
  group: 'scenario' | 'step' | 'hold' | 'beforeAfter';
  /** The step or row number counted from 1, when the group has one. */
  n?: number;
  /** The key of the text in the message catalogue. */
  field: string;
}

export function newFlowDraft(renderer: RendererId = RENDERER_IDS[0]!): FlowDraft {
  const pair = (): L => ({ vi: null, en: null });
  return {
    scenario: {
      version: 1,
      renderer,
      scene: scenesOf(renderer)[0] ?? null,
      title: pair(),
      note: pair(),
      steps: [{ on: [], run: [], title: pair(), text: pair(), log: [] }],
      beforeAfter: [],
      staticCaption: pair(),
    },
  };
}

export function flowDraftOf(scenario: FlowScenario | null | undefined): FlowDraft | null {
  if (!scenario || scenario.version !== 1 || !isRenderer(scenario.renderer)) {
    return null;
  }
  return { scenario: structuredClone(scenario) };
}

/** The scenario of a save. */
export function flowRequest(draft: FlowDraft): FlowScenario {
  return draft.scenario;
}

/** The list of texts a form shows, in reading order. */
export function textEntries(scenario: FlowScenario): TextEntry[] {
  const out: TextEntry[] = [];
  const pair = (path: (string | number)[], group: TextEntry['group'], field: string, n?: number) =>
    out.push({ path, kind: 'pair', group, field, n });
  const lines = (
    base: (string | number)[],
    group: TextEntry['group'],
    field: string,
    list: unknown,
    n?: number,
  ) =>
    ((list as unknown[] | undefined) ?? []).forEach((_, index) =>
      out.push({
        path: [...base, index, 'message'],
        kind: 'line',
        group,
        field,
        n: n ?? index + 1,
      }),
    );
  pair(['title'], 'scenario', 'title');
  pair(['note'], 'scenario', 'note');
  pair(['staticCaption'], 'scenario', 'staticCaption');
  (scenario.steps ?? []).forEach((step, index) => {
    const n = index + 1;
    pair(['steps', index, 'title'], 'step', 'stepTitle', n);
    pair(['steps', index, 'text'], 'step', 'stepText', n);
    if (step.button) pair(['steps', index, 'button'], 'step', 'stepButton', n);
    if (step.link?.label) pair(['steps', index, 'link', 'label'], 'step', 'stepLink', n);
    lines(['steps', index, 'log'], 'step', 'logLine', step.log, n);
  });
  const hold = scenario.hold;
  if (hold) {
    pair(['hold', 'label'], 'hold', 'holdLabel');
    pair(['hold', 'title'], 'hold', 'holdTitle');
    pair(['hold', 'text'], 'hold', 'holdText');
    pair(['hold', 'backTitle'], 'hold', 'holdBackTitle');
    pair(['hold', 'backText'], 'hold', 'holdBackText');
  }
  (scenario.beforeAfter ?? []).forEach((_, index) => {
    pair(['beforeAfter', index, 'label'], 'beforeAfter', 'baLabel', index + 1);
    pair(['beforeAfter', index, 'before'], 'beforeAfter', 'baBefore', index + 1);
    pair(['beforeAfter', index, 'after'], 'beforeAfter', 'baAfter', index + 1);
  });
  return out;
}

function at(root: unknown, path: (string | number)[]): unknown {
  return path.reduce<unknown>(
    (node, key) => (node as Record<string | number, unknown> | undefined)?.[key],
    root,
  );
}

export const pairAt = (scenario: FlowScenario, path: (string | number)[]): L => {
  const value = at(scenario, path) as Partial<L> | undefined;
  return { vi: value?.vi ?? null, en: value?.en ?? null };
};

export const lineAt = (scenario: FlowScenario, path: (string | number)[]): string =>
  String(at(scenario, path) ?? '');

/** A copy of the scenario with the text at the path replaced; an empty text is stored as `null` in a pair. */
export function withText(
  scenario: FlowScenario,
  path: (string | number)[],
  value: string,
  lang?: 'vi' | 'en',
): FlowScenario {
  const next = structuredClone(scenario) as unknown as Record<string | number, unknown>;
  let node = next;
  for (const key of path.slice(0, -1)) {
    node = node[key] as Record<string | number, unknown>;
  }
  const last = path[path.length - 1]!;
  if (lang) {
    const pair = (node[last] ?? { vi: null, en: null }) as Record<string, string | null>;
    node[last] = { ...pair, [lang]: value.trim() === '' ? null : value };
  } else {
    node[last] = value;
  }
  return next as unknown as FlowScenario;
}

/** The JSON a person edits in the advanced box, and what a typed JSON gives back (null when it is not a scenario). */
export const flowJson = (scenario: FlowScenario): string => JSON.stringify(scenario, null, 2);

export function flowFromJson(text: string): FlowScenario | null {
  try {
    const value = JSON.parse(text) as FlowScenario;
    return value && typeof value === 'object' && value.version === 1 && isRenderer(value.renderer)
      ? value
      : null;
  } catch {
    return null;
  }
}
