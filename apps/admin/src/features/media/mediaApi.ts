import type { components } from '@portfolio/api-client';
import { ADMIN_HEADERS } from '@/features/auth/authApi';
import { createApi } from '@/lib/api';
import type { RuntimeConfig } from '@/lib/config';
import type { MessageKey } from '@/i18n/messages';

export type MediaItem = components['schemas']['MediaItem'];
export type MediaPage = components['schemas']['MediaPage'];
export type MediaUsage = components['schemas']['MediaUsageItem'];
export type ProjectOption = components['schemas']['ProjectOption'];

/** The largest file the API takes (BR1.1); a bigger one is refused here without being sent. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type MediaResult<T> =
  | { kind: 'ok'; data: T }
  /** 401: the session is over. */
  | { kind: 'unauthenticated' }
  /** 404 `not_found`; `target` says which of the project and the image is gone for the cover calls. */
  | { kind: 'not-found'; target: 'project' | 'media' | null }
  /** 409 `media_in_use`: the image is the cover of these projects. */
  | { kind: 'in-use'; usages: MediaUsage[] }
  /** 409 `project_deleted`: the project is in the trash. */
  | { kind: 'project-deleted' }
  /** Everything else: temporary, the owner can try again. */
  | { kind: 'failed' };

export type UploadResult =
  | { kind: 'ok'; item: MediaItem }
  | { kind: 'unauthenticated' }
  | { kind: 'failed'; reason: MessageKey };

export interface MediaApi {
  list: (page: number) => Promise<MediaResult<MediaPage>>;
  upload: (file: File, onProgress: (percent: number) => void) => Promise<UploadResult>;
  remove: (id: string) => Promise<MediaResult<null>>;
  usages: (id: string) => Promise<MediaResult<MediaUsage[]>>;
  updateAlt: (id: string, altVi: string, altEn: string) => Promise<MediaResult<MediaItem>>;
  coverOptions: () => Promise<MediaResult<ProjectOption[]>>;
  setCover: (projectId: string, mediaId: string) => Promise<MediaResult<null>>;
  removeCover: (projectId: string) => Promise<MediaResult<null>>;
}

interface Answer {
  response: Response;
  data?: unknown;
  error?: unknown;
}

function fieldOf(error: unknown, name: string): unknown {
  return typeof error === 'object' && error !== null
    ? (error as Record<string, unknown>)[name]
    : undefined;
}

function resultOf<T>({ response, data, error }: Answer): MediaResult<T> {
  if (response.status === 204) {
    return { kind: 'ok', data: null as T };
  }
  if (response.ok && typeof data === 'object' && data !== null) {
    return { kind: 'ok', data: data as T };
  }
  // Only an answer of the API counts: a page of a proxy with the same status is a failure.
  const code = fieldOf(error, 'code');
  if (response.status === 401 && typeof code === 'string') {
    return { kind: 'unauthenticated' };
  }
  if (response.status === 404 && code === 'not_found') {
    const target = fieldOf(error, 'target');
    return {
      kind: 'not-found',
      target: target === 'project' || target === 'media' ? target : null,
    };
  }
  if (response.status === 409 && code === 'media_in_use') {
    const usages = fieldOf(error, 'usages');
    return { kind: 'in-use', usages: Array.isArray(usages) ? (usages as MediaUsage[]) : [] };
  }
  if (response.status === 409 && code === 'project_deleted') {
    return { kind: 'project-deleted' };
  }
  return { kind: 'failed' };
}

async function call<T>(request: () => Promise<Answer>): Promise<MediaResult<T>> {
  try {
    return resultOf<T>(await request());
  } catch {
    return { kind: 'failed' };
  }
}

/** The text of a refused upload (BR1.2 to BR1.6), looked up by status and stable code. */
export function uploadReason(status: number, code: unknown): MessageKey {
  if (status === 413) return 'media.reason.tooLarge';
  if (status === 415) return 'media.reason.unsupported';
  if (status === 400) return 'media.reason.invalid';
  if (status === 422 && code === 'storage_quota_exceeded') return 'media.reason.quota';
  if (status === 422) return 'media.reason.cannotProcess';
  if (status === 429) return 'media.reason.busy';
  if (status === 503) return 'media.reason.storeDown';
  return 'media.reason.network';
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/** The calls of `/api/admin/media*` and of the project cover. None of them throws. */
export function createMediaApi(
  config: RuntimeConfig,
  origin: string = window.location.origin,
): MediaApi {
  const client = createApi(config, origin);
  const headers = ADMIN_HEADERS;
  const base = new URL(config.apiUrl, origin).href.replace(/\/$/, '');

  return {
    list: (page) =>
      call(() => client.GET('/api/admin/media', { params: { query: { page } }, headers })),
    // `fetch` cannot report how much of a body went out, so the upload uses XMLHttpRequest for the progress bar.
    upload: (file, onProgress) =>
      new Promise<UploadResult>((resolve) => {
        const request = new XMLHttpRequest();
        request.open('POST', `${base}/api/admin/media`);
        for (const [name, value] of Object.entries(headers)) {
          request.setRequestHeader(name, value);
        }
        request.upload.onprogress = (event) => {
          if (event.lengthComputable && event.total > 0) {
            onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
          }
        };
        request.onerror = () => resolve({ kind: 'failed', reason: 'media.reason.network' });
        request.ontimeout = request.onerror;
        request.onload = () => {
          const body = parse(request.responseText);
          if (request.status === 201 && typeof body === 'object' && body !== null) {
            resolve({ kind: 'ok', item: body as MediaItem });
            return;
          }
          const code = fieldOf(body, 'code');
          if (request.status === 401 && typeof code === 'string') {
            resolve({ kind: 'unauthenticated' });
            return;
          }
          resolve({ kind: 'failed', reason: uploadReason(request.status, code) });
        };
        const form = new FormData();
        form.append('file', file, file.name);
        request.send(form);
      }),
    remove: (id) =>
      call(() => client.DELETE('/api/admin/media/{id}', { params: { path: { id } }, headers })),
    usages: (id) =>
      call(() => client.GET('/api/admin/media/{id}/usages', { params: { path: { id } }, headers })),
    updateAlt: (id, altVi, altEn) =>
      call(() =>
        client.PUT('/api/admin/media/{id}/alt', {
          params: { path: { id } },
          body: { altVi, altEn },
          headers,
        }),
      ),
    coverOptions: () => call(() => client.GET('/api/admin/projects/cover-options', { headers })),
    setCover: (projectId, mediaId) =>
      call(() =>
        client.PUT('/api/admin/projects/{id}/cover', {
          params: { path: { id: projectId } },
          body: { mediaId },
          headers,
        }),
      ),
    removeCover: (projectId) =>
      call(() =>
        client.DELETE('/api/admin/projects/{id}/cover', {
          params: { path: { id: projectId } },
          headers,
        }),
      ),
  };
}
