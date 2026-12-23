import type { FlowScenario } from '@portfolio/api-client';
import { LIMITS, isRenderer, scenesOf, type RendererId } from './renderers';

export type FlowLocale = 'en' | 'vi';

type Pair = { readonly en?: string | null; readonly vi?: string | null } | null | undefined;
type Tuple = [string, string];
type LogTuple = [string, string, string, number];

/** What the drawing code of the prototype reads: one entry per step with the two languages side by side. */
export interface ProtoStep {
  on: string[];
  run: string[][];
  p?: [number, number];
  en: Tuple;
  vi: Tuple;
  btn?: Tuple;
  log: LogTuple[];
  link?: [string, string, string];
}

export interface ProtoFlow {
  t: Tuple;
  renderer: RendererId;
  scene?: string;
  note?: Tuple;
  steps: ProtoStep[];
  hold?: {
    cls: string;
    before: number;
    count: boolean;
    label: Tuple;
    en: Tuple;
    vi: Tuple;
    off: string[];
    bad: string[];
    on: string[];
    run: string[][];
    log: LogTuple[];
    more: LogTuple[];
    backEn: Tuple;
    backVi: Tuple;
    backLog: LogTuple[];
  };
}

function text(pair: Pair, locale: FlowLocale, max: number): string | null {
  const value = pair?.[locale];
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === '' || trimmed.length > max ? null : trimmed;
}

/** The static caption of a scenario in the language, for the page that cannot draw it. */
export function staticCaptionOf(
  raw: FlowScenario | null | undefined,
  locale: FlowLocale,
): string | null {
  return text(raw?.staticCaption, locale, LIMITS.staticCaptionMaxLength);
}

const pair = (value: Pair): Tuple => [value?.en ?? '', value?.vi ?? ''];
type Lines = NonNullable<FlowScenario['steps']>[number]['log'];
const logOf = (lines: Lines) =>
  (lines ?? []).map((line): LogTuple => [
    line.source ?? '',
    line.message ?? '',
    line.status ?? '',
    line.ms ?? 0,
  ]);

/**
 * Reads a scenario for the language. It follows the same closed list and limits as the API and gives null for anything that
 * cannot be drawn (an unknown renderer or scene, too many steps, a step without text in the language): the page then shows the
 * static caption. `href` turns the path of a link of a step into the address of the page in the language.
 */
export function parseFlow(
  raw: FlowScenario | null | undefined,
  locale: FlowLocale,
  href: (path: string) => string = (path) => path,
): ProtoFlow | null {
  if (!raw || raw.version !== 1 || !isRenderer(raw.renderer)) {
    return null;
  }
  const renderer = raw.renderer;
  const scene = raw.scene ?? undefined;
  const scenes = scenesOf(renderer);
  if (scenes.length > 0 ? scene === undefined || !scenes.includes(scene) : scene !== undefined) {
    return null;
  }
  const rawSteps = raw.steps ?? [];
  if (rawSteps.length < 1 || rawSteps.length > LIMITS.maxSteps) {
    return null;
  }
  const steps: ProtoStep[] = [];
  for (const step of rawSteps) {
    if (text(step.title, locale, LIMITS.stepTitleMaxLength) === null) {
      return null;
    }
    if ((step.log ?? []).length > LIMITS.maxLogLinesPerStep) {
      return null;
    }
    steps.push({
      on: step.on ?? [],
      run: step.run ?? [],
      p: step.position ? [step.position.x ?? 0, step.position.y ?? 0] : undefined,
      en: pair({ en: step.title?.en, vi: step.text?.en }),
      vi: pair({ en: step.title?.vi, vi: step.text?.vi }),
      btn: step.button ? pair(step.button) : undefined,
      log: logOf(step.log),
      link: step.link?.href
        ? [href(step.link.href), step.link.label?.en ?? '', step.link.label?.vi ?? '']
        : undefined,
    });
  }
  const hold = raw.hold;
  return {
    t: pair(raw.title),
    renderer,
    scene,
    note: raw.note?.en || raw.note?.vi ? pair(raw.note) : undefined,
    steps,
    hold: hold
      ? {
          cls: hold.cls ?? '',
          before: hold.before ?? 0,
          count: hold.count ?? false,
          label: pair(hold.label),
          en: [hold.title?.en ?? '', hold.text?.en ?? ''],
          vi: [hold.title?.vi ?? '', hold.text?.vi ?? ''],
          off: hold.off ?? [],
          bad: hold.bad ?? [],
          on: hold.on ?? [],
          run: hold.run ?? [],
          log: logOf(hold.log),
          more: logOf(hold.more),
          backEn: [hold.backTitle?.en ?? '', hold.backText?.en ?? ''],
          backVi: [hold.backTitle?.vi ?? '', hold.backText?.vi ?? ''],
          backLog: logOf(hold.backLog),
        }
      : undefined,
  };
}
