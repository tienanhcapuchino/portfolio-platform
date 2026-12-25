/**
 * How often a change was announced for each cache tag, in this process. The number goes into the headers of a cached read, and
 * the headers are part of its cache key: after a change the old answer is not found any more, so the first visitor gets the
 * new one.
 *
 * `revalidateTag(tag, { expire: 0 })` alone does not promise that. Next.js notes the change with `Date.now()` and compares it
 * with `performance.now()`; when the two clocks have drifted apart (a virtual machine whose time was corrected), the old
 * answer counts as usable for that long and is served once more.
 */
const KEY = Symbol.for('portfolio.web.content-versions');
type Holder = typeof globalThis & { [KEY]?: Map<string, number> };

// On the global object: the route that hears of a change and the pages are separate bundles of one process.
const versions = (): Map<string, number> => ((globalThis as Holder)[KEY] ??= new Map());

export const CONTENT_VERSION_HEADER = 'x-content-version';

/** Notes a change of the content behind a tag. Only known tags get here (`verifyRevalidation`). */
export function announceChange(tag: string): void {
  versions().set(tag, (versions().get(tag) ?? 0) + 1);
}

/** The header of a cached read with these tags; empty until a change of one of them was announced. */
export function contentVersionHeaders(tags: readonly string[]): Record<string, string> {
  const numbers = tags.map((tag) => versions().get(tag) ?? 0);
  return numbers.some((n) => n > 0) ? { [CONTENT_VERSION_HEADER]: numbers.join('.') } : {};
}

/** For tests: forget every change. */
export function resetContentVersions(): void {
  versions().clear();
}
