import type { components } from '@portfolio/api-client';
import { ADMIN_HEADERS } from '@/features/auth/authApi';
import { call } from '@/features/content/contentApi';
import type { Answer, ApiResult, Language } from '@/features/content/contentApi';
import { createApi } from '@/lib/api';
import type { RuntimeConfig } from '@/lib/config';

type Schemas = components['schemas'];

export type CvLayout = Schemas['CvLayout'];
export type CvLayoutState = Schemas['CvLayoutState'];
export type CvPreview = Schemas['CvPreview'];
export type CvTemplate = Schemas['CvTemplate'];
export type CvColors = Schemas['CvColors'];
export type CvPalette = Schemas['CvPaletteItem'];
export type CvPaletteList = Schemas['CvPaletteList'];
export type CvPaletteInput = Schemas['CvPaletteInput'];

/** A preview has two more ways to give no PDF. */
export type CvPreviewResult = ApiResult<CvPreview> | { kind: 'busy' } | { kind: 'unavailable' };

/** The calls of the CV layout (U12), through the generated client. None of them throws. */
export function createCvApi(config: RuntimeConfig, origin: string = window.location.origin) {
  const client = createApi(config, origin);
  const headers = ADMIN_HEADERS;
  return {
    get: (lang: Language): Promise<ApiResult<CvLayoutState>> =>
      call(() =>
        client.GET('/api/admin/cv-layout/{lang}', { params: { path: { lang } }, headers }),
      ),
    save: (lang: Language, version: number, body: CvLayout): Promise<ApiResult<CvLayoutState>> =>
      call(() =>
        client.PUT('/api/admin/cv-layout/{lang}', {
          params: { path: { lang }, header: { 'If-Match': version } },
          body,
          headers,
        }),
      ),
    publish: (
      lang: Language,
      version: number,
      publishedVersion: number,
    ): Promise<ApiResult<CvLayoutState>> =>
      call(() =>
        client.POST('/api/admin/cv-layout/{lang}/publish', {
          params: { path: { lang }, header: { 'If-Match': version } },
          body: { publishedVersion },
          headers,
        }),
      ),
    restore: (lang: Language, publishedVersion: number): Promise<ApiResult<CvLayoutState>> =>
      call(() =>
        client.POST('/api/admin/cv-layout/{lang}/restore', {
          params: { path: { lang } },
          body: { publishedVersion },
          headers,
        }),
      ),
    listPalettes: (): Promise<ApiResult<CvPaletteList>> =>
      call(() => client.GET('/api/admin/cv-palettes', { headers })),
    createPalette: (body: CvPaletteInput): Promise<ApiResult<CvPalette>> =>
      call(() => client.POST('/api/admin/cv-palettes', { body, headers })),
    updatePalette: (
      id: string,
      version: number,
      body: CvPaletteInput,
    ): Promise<ApiResult<CvPalette>> =>
      call(() =>
        client.PUT('/api/admin/cv-palettes/{id}', {
          params: { path: { id }, header: { 'If-Match': version } },
          body,
          headers,
        }),
      ),
    deletePalette: (id: string, version: number): Promise<ApiResult<null>> =>
      call(() =>
        client.DELETE('/api/admin/cv-palettes/{id}', {
          params: { path: { id }, header: { 'If-Match': version } },
          headers,
        }),
      ),
    preview: async (lang: Language, body: CvLayout): Promise<CvPreviewResult> => {
      let status = 0;
      const result = await call<CvPreview>(async () => {
        const answer: Answer = await client.POST('/api/admin/cv-layout/{lang}/preview', {
          params: { path: { lang } },
          body,
          headers,
        });
        status = answer.response.status;
        return answer;
      });
      if (result.kind === 'failed' && status === 503) {
        return { kind: 'busy' };
      }
      if (result.kind === 'failed' && status === 404) {
        return { kind: 'unavailable' };
      }
      return result;
    },
  };
}
