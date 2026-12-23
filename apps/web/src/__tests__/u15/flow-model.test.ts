import {
  LIMITS,
  RENDERER_IDS,
  actorsOf,
  beforeAfterOf,
  parseFlow,
  staticCaptionOf,
} from '@portfolio/flow-sim';
import { scenarioFor } from './flow-fixtures';

describe('the closed list of renderers (U15, ADR-0045)', () => {
  it('has the seven renderers of the design, each with actors and at most the limit of toggles', () => {
    expect(RENDERER_IDS).toEqual([
      'cabinet-stepper',
      'camera-db',
      'conveyor',
      'pc-grid',
      'two-tanks',
      'lanes',
      'envelope',
    ]);
    for (const id of RENDERER_IDS) {
      expect(actorsOf(id).length).toBeGreaterThan(2);
      expect(actorsOf(id).length).toBeLessThanOrEqual(LIMITS.maxActors);
    }
  });
});

describe('parseFlow', () => {
  it.each(RENDERER_IDS)('reads a scenario of %s in each language', (renderer) => {
    const en = parseFlow(scenarioFor(renderer), 'en')!;
    const vi = parseFlow(scenarioFor(renderer), 'vi')!;

    expect(en.renderer).toBe(renderer);
    expect(en.steps).toHaveLength(actorsOf(renderer).length);
    expect(en.steps[0]!.title).toBe(`Step 0 ${actorsOf(renderer)[0]}`);
    expect(vi.steps[0]!.title).toBe(`Bước 0 ${actorsOf(renderer)[0]}`);
    expect(en.title).toBe(`Flow of ${renderer}`);
    expect(en.beforeAfter).toEqual([{ label: 'Speed', before: '24 h', after: '60 min' }]);
  });

  it('reads the cover step when it is a step of the scenario, and the last step otherwise', () => {
    const raw = scenarioFor('camera-db');

    expect(parseFlow(raw, 'en')!.coverStep).toBeNull();
    expect(parseFlow({ ...raw, coverStep: 1 }, 'en')!.coverStep).toBe(1);
    expect(parseFlow({ ...raw, coverStep: raw.steps!.length }, 'en')!.coverStep).toBeNull();
    expect(parseFlow({ ...raw, coverStep: -1 }, 'en')!.coverStep).toBeNull();
  });

  it('keeps every text as plain text: a tag in a message stays characters', () => {
    const model = parseFlow(scenarioFor('envelope'), 'en')!;

    expect(model.steps[0]!.log[0]!.message).toBe('event 0 <b>x</b>');
  });

  it('gives null for anything that cannot be drawn', () => {
    const base = scenarioFor('camera-db');
    const bad: Record<string, unknown> = {
      'no scenario': null,
      'a version that is not 1': { ...base, version: 2 },
      'a renderer that is not on the list': { ...base, renderer: 'hologram' },
      'an actor that the renderer does not know': {
        ...base,
        steps: [{ ...base.steps![0], actor: 'cloud' }],
      },
      'no step': { ...base, steps: [] },
      'too many steps': { ...base, steps: Array.from({ length: 11 }, () => base.steps![0]) },
      'a step without a title in the language (English here)': {
        ...base,
        steps: [{ ...base.steps![0], title: { en: '', vi: 'chỉ tiếng Việt' } }],
      },
      'more log lines than the limit': {
        ...base,
        steps: [
          {
            ...base.steps![0],
            log: Array.from({ length: 4 }, () => ({ source: 'a', message: 'b' })),
          },
        ],
      },
      'a log status that is not known': {
        ...base,
        steps: [{ ...base.steps![0], log: [{ source: 'a', message: 'b', status: 'fatal' }] }],
      },
      'a negative delay': {
        ...base,
        steps: [{ ...base.steps![0], log: [{ source: 'a', message: 'b', ms: -1 }] }],
      },
      'a toggle that the renderer does not have': {
        ...base,
        toggles: [{ key: 'queue-down', label: { en: 'x', vi: 'x' }, affects: [] }],
      },
      'a toggle that affects an unknown actor': {
        ...base,
        toggles: [{ key: 'db-down', label: { en: 'x', vi: 'x' }, affects: ['cloud'] }],
      },
      'a text over its limit': {
        ...base,
        steps: [
          { ...base.steps![0], title: { en: 'x'.repeat(LIMITS.stepTitleMaxLength + 1), vi: 'x' } },
        ],
      },
    };

    for (const [name, raw] of Object.entries(bad)) {
      expect(parseFlow(raw as never, 'en'), name).toBeNull();
    }
  });

  it('draws a step without text, and a part or a switch without a name, using the key as the name', () => {
    const base = scenarioFor('camera-db');
    const raw = {
      ...base,
      actors: [{ key: 'gateway', label: { en: '', vi: 'Cổng' } }],
      steps: [{ ...base.steps![0], text: { en: '', vi: 'x' } }],
      toggles: [{ key: 'db-down', label: { en: '', vi: 'x' }, affects: ['postgres'] }],
    };

    const model = parseFlow(raw, 'en')!;

    expect(model.steps[0]!.text).toBe('');
    expect(model.actors.gateway).toBe('gateway');
    expect(model.toggles[0]!.label).toBe('db-down');
  });

  it('gives null for a language the scenario was not published in (the API empties its texts)', () => {
    const base = scenarioFor('lanes');
    const emptied = JSON.parse(JSON.stringify(base).replaceAll('"vi":"', '"vi":"')) as typeof base;
    for (const step of emptied.steps!) {
      step.title = { en: step.title!.en, vi: '' };
    }

    expect(parseFlow(emptied, 'vi')).toBeNull();
    expect(parseFlow(emptied, 'en')).not.toBeNull();
  });

  it('reads the static caption and the before and after rows on their own, when the stage is not drawable', () => {
    const raw = { ...scenarioFor('lanes'), renderer: 'hologram' };

    expect(parseFlow(raw, 'vi')).toBeNull();
    expect(staticCaptionOf(raw, 'vi')).toBe('Chú thích vi');
    expect(staticCaptionOf(raw, 'en')).toBe('Caption en');
    expect(beforeAfterOf(raw, 'vi')).toEqual([
      { label: 'Tốc độ', before: '24 giờ', after: '60 phút' },
    ]);
    expect(staticCaptionOf(null, 'en')).toBeNull();
    expect(beforeAfterOf(undefined, 'en')).toEqual([]);
  });
});
