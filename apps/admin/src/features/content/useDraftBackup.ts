import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clearDraft, readDraft, sweepDrafts, writeDraft } from '@/lib/draftStorage';
import type { StoredDraft } from '@/lib/draftStorage';

/** How long the editor waits after a key press before it writes the text to the browser. */
export const DRAFT_DEBOUNCE_MS = 600;

export interface DraftBackup {
  /** The draft that was in the browser when the editor opened; null when none, or after it was taken or dropped. */
  saved: StoredDraft | null;
  /** Keeps the text with the version it was based on; written after a short pause. */
  save: (version: number, fields: Record<string, string>) => void;
  /** Writes what is waiting now (before the session ends, before the page closes). */
  flush: () => void;
  /** Deletes the draft: after a save that worked, or when the item is deleted for good (BR11.2). */
  clear: () => void;
  /** Hides the restore notice and keeps the draft in the browser (the text is in the editor now). */
  take: () => void;
}

/**
 * The browser backup of one item (BR11): `key` names it, e.g. `project:<id>`. Only the text of the fields and the version
 * read are kept; they stay in this browser until the owner saves. The draft found when the editor opens is `saved`.
 */
export function useDraftBackup(key: string): DraftBackup {
  // The key whose notice was answered (restored or dropped); a draft of another key is offered again.
  const [answered, setAnswered] = useState<string | null>(null);
  const waiting = useRef<{ key: string; draft: StoredDraft } | null>(null);
  const timer = useRef<number | null>(null);

  const saved = useMemo(() => (answered === key ? null : readDraft(key)), [key, answered]);

  const flush = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    const pending = waiting.current;
    waiting.current = null;
    if (pending) {
      writeDraft(pending.key, pending.draft);
    }
  }, []);

  useEffect(() => {
    sweepDrafts();
    return () => flush();
  }, [key, flush]);

  // A closed tab keeps its text (BR11.1).
  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, [flush]);

  const save = useCallback(
    (version: number, fields: Record<string, string>) => {
      waiting.current = { key, draft: { version, fields, savedAt: Date.now() } };
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
      timer.current = window.setTimeout(flush, DRAFT_DEBOUNCE_MS);
    },
    [key, flush],
  );

  const clear = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    waiting.current = null;
    clearDraft(key);
    setAnswered(key);
  }, [key]);

  const take = useCallback(() => setAnswered(key), [key]);

  return { saved, save, flush, clear, take };
}
