import { useMemo } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import type { ApiResult } from '@/features/content/contentApi';
import type { RuntimeConfig } from '@/lib/config';
import { createBrandingApi } from './brandingApi';
import type { BrandingApi } from './brandingApi';

/**
 * The branding calls behind the session guard: a 401 ends the session once, however many calls got it
 * (the same rule as the content calls). The screen still gets the `unauthenticated` result, so it keeps what was typed.
 */
export function useBrandingApi(config: RuntimeConfig): BrandingApi {
  const { sessionGuard } = useAuth();
  return useMemo(() => {
    const api = createBrandingApi(config);
    const guard = async <T>(call: () => Promise<ApiResult<T>>): Promise<ApiResult<T>> => {
      const ended = sessionGuard();
      const result = await call();
      if (result.kind === 'unauthenticated') {
        ended();
      }
      return result;
    };
    return {
      get: () => guard(() => api.get()),
      put: (version, body) => guard(() => api.put(version, body)),
    };
  }, [config, sessionGuard]);
}
