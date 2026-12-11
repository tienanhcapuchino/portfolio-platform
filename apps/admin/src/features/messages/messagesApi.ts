import type { components } from '@portfolio/api-client';
import { ADMIN_HEADERS } from '@/features/auth/authApi';
import { createApi } from '@/lib/api';
import type { RuntimeConfig } from '@/lib/config';

export type MessageSummary = components['schemas']['MessageSummary'];
export type MessagePage = components['schemas']['MessagePage'];
export type MessageDetail = components['schemas']['MessageDetail'];

export type ApiResult<T> =
  | { kind: 'ok'; data: T }
  /** 401: the session is over. */
  | { kind: 'unauthenticated' }
  /** 404 `not_found`: the message is no longer there. */
  | { kind: 'not-found' }
  /** Everything else, a 5xx and a network error included: temporary, the owner can try again (BR5.2). */
  | { kind: 'failed' };

export interface MessagesApi {
  list: (page: number) => Promise<ApiResult<MessagePage>>;
  unreadCount: () => Promise<ApiResult<{ count: number }>>;
  get: (id: string) => Promise<ApiResult<MessageDetail>>;
  mark: (id: string, read: boolean) => Promise<ApiResult<null>>;
  remove: (id: string) => Promise<ApiResult<null>>;
}

const MESSAGE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Answer {
  response: Response;
  data?: unknown;
  error?: unknown;
}

function resultOf<T>({ response, data, error }: Answer): ApiResult<T> {
  if (response.status === 204) {
    return { kind: 'ok', data: null as T };
  }
  if (response.ok && typeof data === 'object' && data !== null) {
    return { kind: 'ok', data: data as T };
  }
  // Only an answer of the API counts: a page of a proxy with the same status is a failure.
  const code =
    typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined;
  if (response.status === 401 && typeof code === 'string') {
    return { kind: 'unauthenticated' };
  }
  if (response.status === 404 && code === 'not_found') {
    return { kind: 'not-found' };
  }
  return { kind: 'failed' };
}

async function call<T>(request: () => Promise<Answer>): Promise<ApiResult<T>> {
  try {
    return resultOf<T>(await request());
  } catch {
    return { kind: 'failed' };
  }
}

/** The calls of `/api/admin/messages*`. None of them throws. */
export function createMessagesApi(config: RuntimeConfig): MessagesApi {
  const client = createApi(config);
  const headers = ADMIN_HEADERS;

  return {
    list: (page) =>
      call(() => client.GET('/api/admin/messages', { params: { query: { page } }, headers })),
    unreadCount: () => call(() => client.GET('/api/admin/messages/unread-count', { headers })),
    get: (id) =>
      MESSAGE_ID.test(id)
        ? call(() => client.GET('/api/admin/messages/{id}', { params: { path: { id } }, headers }))
        : // An address with a wrong id is a message that is not there (BR5.1).
          Promise.resolve({ kind: 'not-found' }),
    mark: (id, read) =>
      call(() =>
        client.POST(read ? '/api/admin/messages/{id}/read' : '/api/admin/messages/{id}/unread', {
          params: { path: { id } },
          headers,
        }),
      ),
    remove: (id) =>
      call(() => client.DELETE('/api/admin/messages/{id}', { params: { path: { id } }, headers })),
  };
}
