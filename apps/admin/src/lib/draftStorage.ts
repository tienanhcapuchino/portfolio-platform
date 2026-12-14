/**
 * The unsaved text of the content editors, kept in this browser only (BR11). The keys name the content, the value holds
 * the text of the fields and the version that was read; never a password, a code or a session (BR11.3). Every call is
 * wrapped in try/catch and gives null or false when the storage cannot be used. This is the third place the admin
 * writes in the browser, beside `browserStorage.ts` (see the interpretation in the stage memory).
 */

export const DRAFT_PREFIX = 'pf-admin-draft:';

/** A draft is dropped after seven days (BR11.2). */
export const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface StoredDraft {
  /** The version of the item when the text was started. */
  version: number;
  fields: Record<string, string>;
  savedAt: number;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function draftKey(kind: string, id: string): string {
  return `${DRAFT_PREFIX}${kind}:${id}`;
}

function isDraft(value: unknown): value is StoredDraft {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const draft = value as Record<string, unknown>;
  if (typeof draft.version !== 'number' || typeof draft.savedAt !== 'number') {
    return false;
  }
  const fields = draft.fields;
  return (
    typeof fields === 'object' &&
    fields !== null &&
    Object.values(fields).every((text) => typeof text === 'string')
  );
}

export function clearDraft(key: string): void {
  try {
    storage()?.removeItem(key);
  } catch {
    // Nothing to clear.
  }
}

/** The draft of a key, or null when there is none, it is older than 7 days or it has the wrong shape. */
export function readDraft(key: string, now: number = Date.now()): StoredDraft | null {
  let text: string | null = null;
  try {
    text = storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
  if (text === null) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(text);
    if (isDraft(value) && now - value.savedAt <= DRAFT_TTL_MS) {
      return value;
    }
  } catch {
    // Not JSON: dropped below.
  }
  clearDraft(key);
  return null;
}

export function writeDraft(key: string, draft: StoredDraft): boolean {
  try {
    const target = storage();
    if (!target) {
      return false;
    }
    target.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

/** Drops every draft older than 7 days and the unreadable ones; called when an editor opens. */
export function sweepDrafts(now: number = Date.now()): void {
  try {
    const target = storage();
    if (!target) {
      return;
    }
    const keys: string[] = [];
    for (let index = 0; index < target.length; index += 1) {
      const key = target.key(index);
      if (key?.startsWith(DRAFT_PREFIX)) {
        keys.push(key);
      }
    }
    keys.forEach((key) => readDraft(key, now));
  } catch {
    // Nothing to sweep.
  }
}
