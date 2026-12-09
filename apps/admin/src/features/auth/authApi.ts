import type { components } from '@portfolio/api-client';
import { createApi } from '@/lib/api';
import type { RuntimeConfig } from '@/lib/config';

export type SessionInfo = components['schemas']['SessionResponse'];

/** Sent with every call: the API refuses a change without it (BR4.2). The browser adds the Origin itself. */
const ADMIN_HEADERS = { 'X-Portfolio-Admin': '1' };

export type SessionResult =
  | { kind: 'ok'; session: SessionInfo }
  /** 401: no cookie, or a cookie that names no valid session. */
  | { kind: 'unauthenticated'; code: 'unauthenticated' | 'session_expired' }
  /** 404 with a JSON body: the API has the login switched off (BR6.5). */
  | { kind: 'not-enabled' }
  /** A network error, a 5xx, or an answer that is not the API's (for example HTML): the route is missing or the API is down. */
  | { kind: 'unreachable' };

export type LoginResult =
  { kind: 'ok' } | { kind: 'rejected'; code: string } | { kind: 'unreachable' };

export type LogoutResult = { kind: 'ok' } | { kind: 'failed' };

export interface AuthApi {
  getSession: () => Promise<SessionResult>;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<LogoutResult>;
}

function isJson(response: Response): boolean {
  return (response.headers.get('content-type') ?? '').includes('json');
}

function errorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const { code } = error as { code: unknown };
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

/** The three calls of U1 (`/api/admin/auth/*`). None of them ever throws. */
export function createAuthApi(config: RuntimeConfig): AuthApi {
  const client = createApi(config);

  return {
    async getSession() {
      try {
        const { data, error, response } = await client.GET('/api/admin/auth/session', {
          headers: ADMIN_HEADERS,
        });
        if (response.ok && data) {
          return { kind: 'ok', session: data };
        }
        if (response.status === 401 && isJson(response)) {
          return {
            kind: 'unauthenticated',
            code: errorCode(error) === 'session_expired' ? 'session_expired' : 'unauthenticated',
          };
        }
        if (response.status === 404 && isJson(response)) {
          return { kind: 'not-enabled' };
        }
        return { kind: 'unreachable' };
      } catch {
        // No answer, or a 200 whose body is not JSON (the Tunnel route is missing and the page came back).
        return { kind: 'unreachable' };
      }
    },

    async login(email, password) {
      try {
        const { data, error, response } = await client.POST('/api/admin/auth/login', {
          body: { email, password },
          headers: ADMIN_HEADERS,
        });
        if (response.ok && data?.next === 'session') {
          return { kind: 'ok' };
        }
        const code = errorCode(error);
        return isJson(response) && code ? { kind: 'rejected', code } : { kind: 'unreachable' };
      } catch {
        return { kind: 'unreachable' };
      }
    },

    async logout() {
      try {
        const { response } = await client.POST('/api/admin/auth/logout', {
          headers: ADMIN_HEADERS,
        });
        return response.status === 204 ? { kind: 'ok' } : { kind: 'failed' };
      } catch {
        return { kind: 'failed' };
      }
    },
  };
}
