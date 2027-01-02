import { clearDraft, draftKey, readDraft, writeDraft } from '@/lib/draftStorage';
import type { Language } from '@/features/content/contentApi';
import type { CvColors, CvLayout } from './cvApi';

export const COLOURS = ['heading', 'body', 'secondary', 'link', 'divider'] as const;
export type ColourName = (typeof COLOURS)[number];

export const MAX_CASES = 3;

const HEX = /^#[0-9a-f]{6}$/i;

export const isHex = (value: string) => HEX.test(value);

/** The contrast of a colour against the white page (WCAG), or null when the text is not a colour. */
export function contrast(value: string): number | null {
  if (!isHex(value)) {
    return null;
  }
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(value.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.05);
}

/** The rule of the server for one colour: a hex colour, and dark enough unless it is the rule line. */
export function colourIssue(name: ColourName, value: string): boolean {
  const ratio = contrast(value);
  return ratio === null || (name !== 'divider' && ratio < 4.5);
}

/** What is wrong before anything is sent, by the field names of the server. */
export function localIssues(layout: CvLayout): string[] {
  const issues = COLOURS.filter((name) => colourIssue(name, layout.colors[name])).map(
    (name) => `colors.${name}`,
  );
  if (layout.projectMode === 'manual' && layout.projectIds.length === 0) {
    issues.push('projectIds');
  }
  return issues;
}

export const sameColours = (a: CvColors, b: CvColors) =>
  COLOURS.every((name) => a[name].toUpperCase() === b[name].toUpperCase());

export const sameLayout = (a: CvLayout, b: CvLayout) => JSON.stringify(a) === JSON.stringify(b);

/** A copy with the item moved one step; the same list when it is at the end already. */
export function moved<T>(list: readonly T[], index: number, step: -1 | 1): T[] {
  const copy = [...list];
  const other = index + step;
  if (other >= 0 && other < copy.length) {
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

const key = (language: Language) => draftKey('cv-layout', language);

/** The unsaved layout of a language, when it was started on the version that is stored now. */
export function keptDraft(language: Language, version: number): CvLayout | null {
  const draft = readDraft(key(language));
  if (!draft || draft.version !== version) {
    return null;
  }
  try {
    const layout = JSON.parse(draft.fields.layout) as CvLayout;
    return layout?.colors && Array.isArray(layout.sections) && Array.isArray(layout.projectIds)
      ? layout
      : null;
  } catch {
    return null;
  }
}

export function keepDraft(language: Language, version: number, layout: CvLayout | null): void {
  if (layout) {
    writeDraft(key(language), {
      version,
      fields: { layout: JSON.stringify(layout) },
      savedAt: Date.now(),
    });
  } else {
    clearDraft(key(language));
  }
}
