import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiResult } from './contentApi';

export interface Loaded<T> {
  /** The answer for the current `key`; null while the first one is on its way. */
  result: ApiResult<T> | null;
  /** True while a call for the current key and attempt is on its way (an older answer of the same key stays in `result`). */
  loading: boolean;
  /** Asks again for the same key; the answer on screen stays until the new one comes. */
  reload: () => void;
}

/**
 * Loads one thing for a `key` (a page, a tab, an id) and again on `reload`. An answer of an older key is never shown,
 * and an answer that comes after the key changed is dropped.
 */
export function useLoaded<T>(load: () => Promise<ApiResult<T>>, key: string): Loaded<T> {
  const [attempt, setAttempt] = useState(0);
  const [done, setDone] = useState<{ key: string; id: string; result: ApiResult<T> } | null>(null);
  const latest = useRef(load);
  const id = `${key}#${attempt}`;

  useEffect(() => {
    latest.current = load;
  });

  useEffect(() => {
    let current = true;
    void latest.current().then((result) => {
      if (current) {
        setDone({ key, id, result });
      }
    });
    return () => {
      current = false;
    };
  }, [key, id]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  return {
    result: done?.key === key ? done.result : null,
    loading: done?.id !== id,
    reload,
  };
}
