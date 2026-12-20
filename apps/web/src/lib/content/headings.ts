const HEADING = /^ {0,3}(#{1,6})[ \t]+\S/;
const FENCE = /^ {0,3}(```|~~~)/;

export interface HeadingInfo {
  /** The smallest heading level (1 to 6) the text uses outside code blocks, or null when it has none. */
  readonly lowestLevel: number | null;
  /** The first line that is not blank is a heading. */
  readonly startsWithHeading: boolean;
}

/** Reads the headings of a Markdown text, so a section can place them under the heading of the page. */
export function headingInfo(source: string | null): HeadingInfo {
  let lowestLevel: number | null = null;
  let startsWithHeading = false;
  let seenText = false;
  let fence: string | null = null;
  for (const line of (source ?? '').split(/\r?\n/)) {
    const marker = FENCE.exec(line)?.[1] ?? null;
    if (marker !== null) {
      fence = fence === null ? marker : fence === marker ? null : fence;
      seenText = true;
      continue;
    }
    if (fence !== null) {
      continue;
    }
    if (line.trim() === '') {
      continue;
    }
    const level = HEADING.exec(line)?.[1].length ?? null;
    if (level !== null) {
      lowestLevel = lowestLevel === null ? level : Math.min(lowestLevel, level);
      startsWithHeading ||= !seenText;
    }
    seenText = true;
  }
  return { lowestLevel, startsWithHeading };
}

/** How many levels the headings of a text go down so its highest one becomes `target` (never up). */
export function offsetFor(info: HeadingInfo, target: number): number {
  return info.lowestLevel === null ? target - 1 : Math.max(0, target - info.lowestLevel);
}

export interface BodyHeading {
  /** The heading as plain text. */
  readonly text: string;
  /** The anchor of the heading on the page; unique among the headings of one text. */
  readonly id: string;
  /** The line of the heading in the source, from 1. */
  readonly line: number;
}

/** `Key decisions` becomes `key-decisions`; accents are dropped and anything but letters and digits is a dash. */
export function headingSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function plainHeading(line: string): string {
  return line
    .replace(/^ {0,3}#{1,6}[ \t]+/, '')
    .replace(/[ \t]+#+[ \t]*$/, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim();
}

/**
 * The highest headings of a Markdown text (the ones that become the `h2` of the section), outside code blocks, each with an anchor
 * for the table of contents of the page. A repeated title gets `-2`, `-3` so that no anchor is used twice.
 */
export function topHeadings(source: string | null): BodyHeading[] {
  const text = source ?? '';
  const { lowestLevel } = headingInfo(text);
  if (lowestLevel === null) {
    return [];
  }
  const found: BodyHeading[] = [];
  const used = new Map<string, number>();
  let fence: string | null = null;
  text.split(/\r?\n/).forEach((line, index) => {
    const marker = FENCE.exec(line)?.[1] ?? null;
    if (marker !== null) {
      fence = fence === null ? marker : fence === marker ? null : fence;
      return;
    }
    if (fence !== null || HEADING.exec(line)?.[1].length !== lowestLevel) {
      return;
    }
    const plain = plainHeading(line);
    const base = `section-${headingSlug(plain) || 'part'}`;
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    found.push({ text: plain, id: count === 1 ? base : `${base}-${count}`, line: index + 1 });
  });
  return found;
}
