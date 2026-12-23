import type { FlowScenario } from '@portfolio/api-client';
import {
  LIMITS,
  actorsOf,
  isRenderer,
  togglesOf,
  type LogStatus,
  type RendererId,
} from './renderers';

export type FlowLocale = 'en' | 'vi';

export interface FlowLogLine {
  readonly source: string;
  readonly message: string;
  readonly status: LogStatus | null;
  readonly ms: number | null;
}

export interface FlowModel {
  readonly renderer: RendererId;
  readonly title: string | null;
  readonly actors: Readonly<Record<string, string>>;
  readonly steps: readonly {
    readonly actor: string;
    readonly title: string;
    readonly text: string;
    readonly log: readonly FlowLogLine[];
  }[];
  readonly toggles: readonly {
    readonly key: string;
    readonly label: string;
    readonly affects: readonly string[];
  }[];
  readonly beforeAfter: readonly {
    readonly label: string;
    readonly before: string;
    readonly after: string;
  }[];
  readonly staticCaption: string | null;
  /** The step whose picture is the still figure, or null for the last one. */
  readonly coverStep: number | null;
}

type Pair = { readonly en?: string | null; readonly vi?: string | null } | null | undefined;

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

/**
 * Reads a scenario in one language. It follows the same closed list and limits as the API, and gives null for anything
 * that is not drawable (an unknown renderer or actor, too many steps, a step without text in the language): the page then
 * shows the static caption instead of a half-drawn stage. No text is ever read as markup.
 */
export function parseFlow(
  raw: FlowScenario | null | undefined,
  locale: FlowLocale,
): FlowModel | null {
  if (!raw || raw.version !== 1 || !isRenderer(raw.renderer)) {
    return null;
  }
  const renderer = raw.renderer;
  const known = actorsOf(renderer) as readonly string[] | undefined;
  // A scenario of the v7 contract has no actors: it is drawn by the new renderers (U15 step 4); until then the page shows its caption.
  if (!Array.isArray(known)) {
    return null;
  }
  const rawSteps = raw.steps ?? [];
  if (rawSteps.length < 1 || rawSteps.length > LIMITS.maxSteps) {
    return null;
  }

  const actors: Record<string, string> = {};
  for (const actor of raw.actors ?? []) {
    if (!actor.key || !known.includes(actor.key)) {
      return null;
    }
    // A part without a name in this language shows its key, as the player does for a part that is not declared.
    actors[actor.key] = text(actor.label, locale, LIMITS.actorLabelMaxLength) ?? actor.key;
  }
  if (Object.keys(actors).length > LIMITS.maxActors) {
    return null;
  }

  const steps: FlowModel['steps'][number][] = [];
  for (const step of rawSteps) {
    const title = text(step.title, locale, LIMITS.stepTitleMaxLength);
    const body = text(step.text, locale, LIMITS.stepTextMaxLength) ?? '';
    const lines = step.log ?? [];
    if (!step.actor || !known.includes(step.actor) || title === null) {
      return null;
    }
    if (lines.length > LIMITS.maxLogLinesPerStep) {
      return null;
    }
    const log: FlowLogLine[] = [];
    for (const line of lines) {
      const status = line.status ? line.status : null;
      if (
        !line.source ||
        line.source.length > LIMITS.logSourceMaxLength ||
        !line.message ||
        line.message.length > LIMITS.logMessageMaxLength ||
        (status !== null && !['ok', 'warn', 'bad'].includes(status)) ||
        (line.ms != null &&
          (!Number.isInteger(line.ms) || line.ms < 0 || line.ms > LIMITS.logMaxMs))
      ) {
        return null;
      }
      log.push({
        source: line.source,
        message: line.message,
        status: status as LogStatus | null,
        ms: line.ms ?? null,
      });
    }
    steps.push({ actor: step.actor, title, text: body, log });
  }

  const allowedToggles = togglesOf(renderer);
  const rawToggles = raw.toggles ?? [];
  if (rawToggles.length > LIMITS.maxToggles) {
    return null;
  }
  const toggles: FlowModel['toggles'][number][] = [];
  for (const toggle of rawToggles) {
    const affects = toggle.affects ?? [];
    if (
      !toggle.key ||
      !allowedToggles.includes(toggle.key) ||
      affects.some((key) => !known.includes(key))
    ) {
      return null;
    }
    toggles.push({
      key: toggle.key,
      label: text(toggle.label, locale, LIMITS.toggleLabelMaxLength) ?? toggle.key,
      affects,
    });
  }

  const beforeAfter: FlowModel['beforeAfter'][number][] = [];
  if ((raw.beforeAfter ?? []).length > LIMITS.maxBeforeAfter) {
    return null;
  }
  for (const row of raw.beforeAfter ?? []) {
    const label = text(row.label, locale, LIMITS.beforeAfterLabelMaxLength);
    const before = text(row.before, locale, LIMITS.beforeAfterValueMaxLength);
    const after = text(row.after, locale, LIMITS.beforeAfterValueMaxLength);
    if (label !== null && before !== null && after !== null) {
      beforeAfter.push({ label, before, after });
    }
  }

  return {
    renderer,
    title: text(raw.title, locale, LIMITS.titleMaxLength),
    actors,
    steps,
    toggles,
    beforeAfter,
    staticCaption: staticCaptionOf(raw, locale),
    coverStep:
      typeof raw.coverStep === 'number' &&
      Number.isInteger(raw.coverStep) &&
      raw.coverStep >= 0 &&
      raw.coverStep < steps.length
        ? raw.coverStep
        : null,
  };
}

/** The "before and after" rows of a scenario alone, for a project whose stage is not drawable. */
export function beforeAfterOf(
  raw: FlowScenario | null | undefined,
  locale: FlowLocale,
): FlowModel['beforeAfter'] {
  const rows: FlowModel['beforeAfter'][number][] = [];
  for (const row of (raw?.beforeAfter ?? []).slice(0, LIMITS.maxBeforeAfter)) {
    const label = text(row.label, locale, LIMITS.beforeAfterLabelMaxLength);
    const before = text(row.before, locale, LIMITS.beforeAfterValueMaxLength);
    const after = text(row.after, locale, LIMITS.beforeAfterValueMaxLength);
    if (label !== null && before !== null && after !== null) {
      rows.push({ label, before, after });
    }
  }
  return rows;
}
