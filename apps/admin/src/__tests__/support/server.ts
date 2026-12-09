import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

/** The API the tests talk to. A request nobody described fails the test (see setup.ts). */
export const server = setupServer();

export const SESSION_URL = '*/api/admin/auth/session';
export const LOGIN_URL = '*/api/admin/auth/login';
export const LOGOUT_URL = '*/api/admin/auth/logout';

export const OWNER_EMAIL = 'owner@example.test';
// A made up value for the tests, not a real password.
export const FAKE_PASSWORD = 'fake-password-for-tests';

export const SESSION_BODY = {
  email: OWNER_EMAIL,
  twoFactorEnabled: false,
  recoveryCodesRemaining: 0,
  usedRecoveryCodeThisSession: false,
  expiresAt: '2026-12-16T09:00:00+00:00',
};

export function problem(status: number, code: string) {
  return HttpResponse.json(
    { type: `urn:portfolio:error:${code}`, title: code, status, code, traceId: 'abc' },
    { status, headers: { 'content-type': 'application/problem+json' } },
  );
}

/** An API with no session: GET session is 401 `unauthenticated`. */
export const signedOut = http.get(SESSION_URL, () => problem(401, 'unauthenticated'));

/** An API whose session is valid. */
export const signedIn = http.get(SESSION_URL, () => HttpResponse.json(SESSION_BODY));
