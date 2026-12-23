import { describe, expect, it } from 'vitest';
import type { FlowScenario } from '@portfolio/api-client';
import {
  flowDraftOf,
  flowFromJson,
  flowJson,
  flowRequest,
  lineAt,
  newFlowDraft,
  pairAt,
  textEntries,
  withText,
} from '@/features/content/flowDraft';

const scenario: FlowScenario = {
  version: 1,
  renderer: 'systems',
  scene: 'nvr',
  title: { vi: 'Tiêu đề', en: 'Title' },
  note: { vi: null, en: null },
  steps: [
    {
      on: ['a'],
      run: [],
      title: { vi: 'Bước một', en: 'Step one' },
      text: { vi: 'Chữ', en: 'Text' },
      log: [{ source: 'a', message: 'hello', status: 'ok', ms: 5 }],
    },
  ],
  beforeAfter: [],
  staticCaption: { vi: null, en: 'Caption' },
};

describe('flow draft (text only)', () => {
  it('keeps the scenario as it is stored', () => {
    expect(flowRequest(flowDraftOf(scenario)!)).toEqual(scenario);
  });

  it('refuses a scenario of another version or an unknown renderer', () => {
    expect(flowDraftOf(null)).toBeNull();
    expect(flowDraftOf({ ...scenario, renderer: 'hologram' })).toBeNull();
    expect(flowDraftOf({ ...scenario, version: 2 })).toBeNull();
  });

  it('lists the texts in reading order', () => {
    const fields = textEntries(scenario).map((entry) => entry.field);
    expect(fields.slice(0, 5)).toEqual(['title', 'note', 'staticCaption', 'stepTitle', 'stepText']);
    expect(fields).toContain('logLine');
  });

  it('changes one language of one text and stores an empty text as null', () => {
    const next = withText(scenario, ['steps', 0, 'title'], 'Mới', 'en');
    expect(pairAt(next, ['steps', 0, 'title'])).toEqual({ vi: 'Bước một', en: 'Mới' });
    expect(
      pairAt(withText(next, ['steps', 0, 'title'], '  ', 'vi'), ['steps', 0, 'title']).vi,
    ).toBeNull();
    expect(pairAt(scenario, ['steps', 0, 'title']).en).toBe('Step one');
  });

  it('changes a log message and leaves its source, status and delay', () => {
    const next = withText(scenario, ['steps', 0, 'log', 0, 'message'], 'bye');
    expect(lineAt(next, ['steps', 0, 'log', 0, 'message'])).toBe('bye');
    expect(next.steps![0]!.log![0]).toEqual({ source: 'a', message: 'bye', status: 'ok', ms: 5 });
  });

  it('starts a new draft on a renderer of the list', () => {
    const draft = newFlowDraft();
    expect(draft.scenario.version).toBe(1);
    expect(draft.scenario.steps).toHaveLength(1);
  });

  it('takes a JSON only when it is a scenario', () => {
    expect(flowFromJson(flowJson(scenario))).toEqual(scenario);
    expect(flowFromJson('{')).toBeNull();
    expect(flowFromJson('{"version":1,"renderer":"nope"}')).toBeNull();
  });
});
