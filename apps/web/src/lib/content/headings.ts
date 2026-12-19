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
