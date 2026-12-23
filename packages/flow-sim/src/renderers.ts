import list from '../../../contracts/flow/renderers.json';

/** The closed list of the flow simulation: one file decides what a scenario may name (ADR-0045). */
export const RENDERER_LIST = list;

export type RendererId = keyof typeof list.renderers;

export const RENDERER_IDS = Object.keys(list.renderers) as RendererId[];

export const LIMITS = list.limits;

export type LogStatus = (typeof list.logStatuses)[number];

export function isRenderer(value: unknown): value is RendererId {
  return typeof value === 'string' && Object.hasOwn(list.renderers, value);
}

export function actorsOf(renderer: RendererId): readonly string[] {
  return list.renderers[renderer].actors;
}

export function togglesOf(renderer: RendererId): readonly string[] {
  return list.renderers[renderer].toggles;
}
