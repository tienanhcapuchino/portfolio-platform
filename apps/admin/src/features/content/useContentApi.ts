import { useMemo } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import type { RuntimeConfig } from '@/lib/config';
import { createContentApi } from './contentApi';
import type { ApiResult, ContentApi } from './contentApi';

type AnyCall = (...args: unknown[]) => Promise<ApiResult<unknown>>;

/**
 * The content calls behind the session guard: a 401 ends the session once, however many calls got it (BR8.1 of U5, BR11.1).
 * The editors still get the `unauthenticated` result, so they can keep the unsaved text first.
 */
export function useContentApi(config: RuntimeConfig): ContentApi {
  const { sessionGuard } = useAuth();
  return useMemo(() => {
    const calls = createContentApi(config) as unknown as Record<string, AnyCall>;
    const guarded: Record<string, AnyCall> = {};
    for (const name of Object.keys(calls)) {
      const call = calls[name]!;
      guarded[name] = async (...args) => {
        const ended = sessionGuard();
        const result = await call(...args);
        if (result.kind === 'unauthenticated') {
          ended();
        }
        return result;
      };
    }
    return guarded as unknown as ContentApi;
  }, [config, sessionGuard]);
}
