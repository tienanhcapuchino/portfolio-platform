import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

export const MESSAGES_URL = '*/api/admin/messages';
export const UNREAD_COUNT_URL = '*/api/admin/messages/unread-count';

/**
 * The API the tests talk to. A request nobody described fails the test (see setup.ts). The one default is the
 * unread number, which the frame asks for behind every session; a test that cares replaces it.
 */
export const server = setupServer(
  http.get(UNREAD_COUNT_URL, () => HttpResponse.json({ count: 0 })),
);

export const SESSION_URL = '*/api/admin/auth/session';
export const LOGIN_URL = '*/api/admin/auth/login';
export const LOGOUT_URL = '*/api/admin/auth/logout';
export const VERIFY_URL = '*/api/admin/auth/2fa/verify';
export const SETUP_START_URL = '*/api/admin/auth/2fa/setup/start';
export const SETUP_CONFIRM_URL = '*/api/admin/auth/2fa/setup/confirm';
export const SETUP_COMPLETE_URL = '*/api/admin/auth/2fa/setup/complete';

// Made up values for the tests: no real key, code or recovery code.
export const APP_CODE = '123456';
export const SETUP_KEY = {
  secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
  otpauthUri:
    'otpauth://totp/Portfolio%20Admin:owner%40example.test?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Portfolio%20Admin&algorithm=SHA1&digits=6&period=30',
  expiresAt: '2026-12-09T09:15:00+00:00',
};
export const RECOVERY_CODES = [
  'AAAAA-BBBBB',
  'CCCCC-DDDDD',
  'EEEEE-FFFFF',
  'GGGGG-HHHHH',
  'JJJJJ-KKKKK',
  'MMMMM-NNNNN',
  'PPPPP-QQQQQ',
  'RRRRR-SSSSS',
  'TTTTT-UUUUU',
  'VVVVV-WWWWW',
];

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
