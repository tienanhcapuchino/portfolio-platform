import type { BrandingSettings, BrandingSettingsRequest } from '@portfolio/api-client';
import { ADMIN_HEADERS } from '@/features/auth/authApi';
import { call } from '@/features/content/contentApi';
import type { ApiResult } from '@/features/content/contentApi';
import { createApi } from '@/lib/api';
import type { RuntimeConfig } from '@/lib/config';

export type { BrandingSettings, BrandingSettingsRequest };

export interface BrandingApi {
  /** `GET /api/admin/branding`: version 0 and every default before the first save. */
  get: () => Promise<ApiResult<BrandingSettings>>;
  /** `PUT /api/admin/branding`: the whole record, with the version the screen read in `If-Match` (0 for the first save). */
  put: (version: number, body: BrandingSettingsRequest) => Promise<ApiResult<BrandingSettings>>;
}

/** The two calls of the branding settings (contract C12), through the generated client. None of them throws. */
export function createBrandingApi(
  config: RuntimeConfig,
  origin: string = window.location.origin,
): BrandingApi {
  const client = createApi(config, origin);
  const headers = ADMIN_HEADERS;
  return {
    get: () => call(() => client.GET('/api/admin/branding', { headers })),
    put: (version, body) =>
      call(() =>
        client.PUT('/api/admin/branding', {
          params: { header: { 'If-Match': version } },
          body,
          headers,
        }),
      ),
  };
}
