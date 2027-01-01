import { useMemo } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import type { RuntimeConfig } from '@/lib/config';
import { createCvApi } from './cvApi';

/** The CV calls behind the session guard: a 401 ends the session once (the rule of the content calls). */
export function useCvApi(config: RuntimeConfig): ReturnType<typeof createCvApi> {
  const { sessionGuard } = useAuth();
  return useMemo(() => {
    const api = createCvApi(config);
    const guard = async <T extends { kind: string }>(call: () => Promise<T>): Promise<T> => {
      const ended = sessionGuard();
      const result = await call();
      if (result.kind === 'unauthenticated') {
        ended();
      }
      return result;
    };
    return {
      get: (lang) => guard(() => api.get(lang)),
      save: (lang, version, body) => guard(() => api.save(lang, version, body)),
      publish: (lang, version, published) => guard(() => api.publish(lang, version, published)),
      preview: (lang, body) => guard(() => api.preview(lang, body)),
      restore: (lang, published) => guard(() => api.restore(lang, published)),
      listPalettes: () => guard(() => api.listPalettes()),
      createPalette: (body) => guard(() => api.createPalette(body)),
      updatePalette: (id, version, body) => guard(() => api.updatePalette(id, version, body)),
      deletePalette: (id, version) => guard(() => api.deletePalette(id, version)),
    };
  }, [config, sessionGuard]);
}
