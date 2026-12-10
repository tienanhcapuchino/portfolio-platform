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

/** What follows the password: the second step or the setup of two factor (BR18.1). Never a session (BR19.1). */
export type LoginNext = 'verify' | 'setup';

export type LoginResult =
  { kind: 'ok'; next: LoginNext } | { kind: 'rejected'; code: string } | { kind: 'unreachable' };

export type LogoutResult = { kind: 'ok' } | { kind: 'failed' };

/** Why a step of the second factor or the setup did not go through (BR18.3, BR18.5). */
export type StepFailure =
  /** 401 `invalid_code`: one answer for every code the API does not accept. */
  | { kind: 'invalid_code' }
  /** 401 `session_expired`: the ticket is gone, so the owner starts again at L1. */
  | { kind: 'expired' }
  /** Any other code of the API (for example 422). */
  | { kind: 'rejected'; code: string }
  | { kind: 'unreachable' };

export type StepResult<T = object> = ({ kind: 'ok' } & T) | StepFailure;

export type CodeKind = 'totp' | 'recovery';

export interface SetupKey {
  secret: string;
  otpauthUri: string;
  expiresAt: string;
}

export interface AuthApi {
  getSession: () => Promise<SessionResult>;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<LogoutResult>;
  verify: (kind: CodeKind, code: string) => Promise<StepResult>;
  setupStart: () => Promise<StepResult<{ key: SetupKey }>>;
  setupConfirm: (code: string) => Promise<StepResult<{ recoveryCodes: string[] }>>;
  setupComplete: () => Promise<StepResult>;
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

/** The one reading of a failed answer of a step: a code the dictionary knows, or "cannot reach". */
function failureOf(response: Response, error: unknown): StepFailure {
  const code = isJson(response) ? errorCode(error) : undefined;
  if (!code) {
    return { kind: 'unreachable' };
  }
  if (response.status === 401 && code === 'invalid_code') {
    return { kind: 'invalid_code' };
  }
  if (response.status === 401 && code === 'session_expired') {
    return { kind: 'expired' };
  }
  return { kind: 'rejected', code };
}

/** The calls of `/api/admin/auth/*`: login (U1, changed by U2), the second step and the setup. None of them ever throws. */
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
        if (response.ok && (data?.next === 'verify' || data?.next === 'setup')) {
          return { kind: 'ok', next: data.next };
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

    async verify(kind, code) {
      try {
        const { error, response } = await client.POST('/api/admin/auth/2fa/verify', {
          body: { kind, code },
          headers: ADMIN_HEADERS,
        });
        return response.status === 204 ? { kind: 'ok' } : failureOf(response, error);
      } catch {
        return { kind: 'unreachable' };
      }
    },

    async setupStart() {
      try {
        const { data, error, response } = await client.POST('/api/admin/auth/2fa/setup/start', {
          headers: ADMIN_HEADERS,
        });
        if (response.ok && data) {
          return { kind: 'ok', key: data };
        }
        return failureOf(response, error);
      } catch {
        return { kind: 'unreachable' };
      }
    },

    async setupConfirm(code) {
      try {
        const { data, error, response } = await client.POST('/api/admin/auth/2fa/setup/confirm', {
          body: { code },
          headers: ADMIN_HEADERS,
        });
        if (response.ok && data) {
          return { kind: 'ok', recoveryCodes: data.recoveryCodes };
        }
        return failureOf(response, error);
      } catch {
        return { kind: 'unreachable' };
      }
    },

    async setupComplete() {
      try {
        const { error, response } = await client.POST('/api/admin/auth/2fa/setup/complete', {
          body: { acknowledged: true },
          headers: ADMIN_HEADERS,
        });
        return response.status === 204 ? { kind: 'ok' } : failureOf(response, error);
      } catch {
        return { kind: 'unreachable' };
      }
    },
  };
}
