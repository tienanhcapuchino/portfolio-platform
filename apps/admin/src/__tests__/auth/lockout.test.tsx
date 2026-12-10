import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatUnlockTime } from '@/features/auth/LockedPage';
import { LANGUAGE_STORAGE_KEY } from '@/i18n/I18nProvider';
import { renderApp } from '../support/render';
import {
  APP_CODE,
  FAKE_PASSWORD,
  LOGIN_URL,
  LOGOUT_URL,
  OWNER_EMAIL,
  SETUP_COMPLETE_URL,
  SETUP_CONFIRM_URL,
  SETUP_KEY,
  SETUP_START_URL,
  SESSION_URL,
  VERIFY_URL,
  problem,
  server,
} from '../support/server';

const NOW = new Date('2026-12-10T08:00:00Z');

/** A 423 `account_locked` as the API sends it: a problem body and the seconds in `Retry-After`. */
function locked(retryAfter: string | null = '3600') {
  const answer = problem(423, 'account_locked');
  return new HttpResponse(answer.body, {
    status: 423,
    headers: {
      'content-type': 'application/problem+json',
      ...(retryAfter === null ? {} : { 'retry-after': retryAfter }),
    },
  });
}

function rateLimited(retryAfter = '12') {
  const answer = problem(429, 'rate_limited');
  return new HttpResponse(answer.body, {
    status: 429,
    headers: { 'content-type': 'application/problem+json', 'retry-after': retryAfter },
  });
}

function anonymousApi(next: 'verify' | 'setup' = 'verify') {
  server.use(
    http.get(SESSION_URL, () => problem(401, 'unauthenticated')),
    http.post(LOGIN_URL, () => HttpResponse.json({ next })),
    http.post(LOGOUT_URL, () => new HttpResponse(null, { status: 204 })),
  );
}

async function signIn(user: ReturnType<typeof userEvent.setup>) {
  renderApp('/login');
  await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
  await user.type(screen.getByTestId('login-password'), FAKE_PASSWORD);
  await user.click(screen.getByTestId('login-submit'));
}

/** The time the lock ends, as the screen shows it: now plus the seconds, in HH:mm of this browser. */
function unlockTime(seconds: number) {
  return formatUnlockTime(NOW.getTime() + seconds * 1000);
}

describe('lockout and rate limit (L3, Alert 429)', () => {
  beforeEach(() => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    // Only Date is faked, so the timers of the page and of the user events run as they always do.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the lock notice with the unlock time on L1 after a 423, keeps the form and clears the password', async () => {
    anonymousApi();
    server.use(http.post(LOGIN_URL, () => locked('3600')));
    const user = userEvent.setup();

    await signIn(user);

    const notice = await screen.findByTestId('login-locked');
    expect(notice).toHaveAttribute('role', 'alert');
    expect(notice).toHaveAttribute('aria-live', 'assertive');
    expect(notice).toHaveTextContent(unlockTime(3600));
    expect(notice).toHaveTextContent(/locked/i);
    expect(notice.textContent).not.toContain(OWNER_EMAIL);
    expect(screen.getByTestId('login-form')).toBeInTheDocument();
    expect(screen.getByTestId('login-email')).toHaveValue(OWNER_EMAIL);
    expect(screen.getByTestId('login-password')).toHaveValue('');
  });

  it('shows the time in Vietnamese when that is the language', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'vi');
    anonymousApi();
    server.use(http.post(LOGIN_URL, () => locked('1800')));
    const user = userEvent.setup();

    await signIn(user);

    expect(await screen.findByTestId('login-locked')).toHaveTextContent(
      `Tài khoản đang bị khóa. Thử lại sau ${unlockTime(1800)}.`,
    );
  });

  it('takes 60 minutes when Retry-After is missing or not a number', async () => {
    anonymousApi();
    server.use(http.post(LOGIN_URL, () => locked(null)));
    const user = userEvent.setup();

    await signIn(user);

    expect(await screen.findByTestId('login-locked')).toHaveTextContent(unlockTime(3600));
  });

  it('lets the owner send the form again while locked, and each 423 gives the same notice', async () => {
    anonymousApi();
    let calls = 0;
    server.use(
      http.post(LOGIN_URL, () => {
        calls += 1;
        return locked('3000');
      }),
    );
    const user = userEvent.setup();

    await signIn(user);
    await screen.findByTestId('login-locked');
    await user.type(screen.getByTestId('login-password'), FAKE_PASSWORD);
    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('login-locked')).toHaveTextContent(unlockTime(3000));
    expect(calls).toBe(2);
  });

  it('calculates the time again after a reload: the page keeps nothing', async () => {
    anonymousApi();
    server.use(http.post(LOGIN_URL, () => locked('3600')));
    const user = userEvent.setup();
    await signIn(user);
    await screen.findByTestId('login-locked');
    const stored =
      JSON.stringify({ ...window.localStorage }) + JSON.stringify({ ...window.sessionStorage });
    expect(stored).not.toMatch(/lock|until/i);

    cleanup();
    vi.setSystemTime(new Date(NOW.getTime() + 600_000));
    server.use(http.post(LOGIN_URL, () => locked('3000')));
    const second = userEvent.setup();
    await signIn(second);

    expect(await screen.findByTestId('login-locked')).toHaveTextContent(
      formatUnlockTime(NOW.getTime() + 600_000 + 3000 * 1000),
    );
  });

  it.each([
    ['verify', 'two-factor-form'],
    ['setup', 'setup-step-key'],
  ] as const)(
    'a 423 at the first call of the %s step goes back to L1 with the notice',
    async (next, marker) => {
      anonymousApi(next);
      server.use(
        http.post(VERIFY_URL, () => locked('3600')),
        http.post(SETUP_START_URL, () => HttpResponse.json(SETUP_KEY)),
        http.post(SETUP_CONFIRM_URL, () => locked('3600')),
        http.post(SETUP_COMPLETE_URL, () => locked('3600')),
      );
      const user = userEvent.setup();
      await signIn(user);
      await screen.findByTestId(marker);

      if (next === 'verify') {
        await user.type(screen.getByTestId('two-factor-code'), APP_CODE);
        await user.click(screen.getByTestId('two-factor-submit'));
      } else {
        await user.click(await screen.findByTestId('setup-next'));
        await user.type(await screen.findByTestId('setup-code'), APP_CODE);
        await user.click(screen.getByTestId('setup-confirm'));
      }

      expect(await screen.findByTestId('login-locked')).toHaveTextContent(unlockTime(3600));
      expect(screen.queryByTestId('two-factor-form')).not.toBeInTheDocument();
      expect(screen.queryByTestId('setup-card')).not.toBeInTheDocument();
      expect(screen.getByTestId('login-form')).toBeInTheDocument();
      expect(screen.getByTestId('login-password')).toHaveValue('');
    },
  );

  it('a 423 at the start of the setup goes back to L1', async () => {
    anonymousApi('setup');
    server.use(http.post(SETUP_START_URL, () => locked('600')));
    const user = userEvent.setup();

    await signIn(user);

    expect(await screen.findByTestId('login-locked')).toHaveTextContent(unlockTime(600));
    expect(screen.queryByTestId('setup-card')).not.toBeInTheDocument();
  });

  it('a 429 on L1 shows an Alert with the seconds and the owner can send again', async () => {
    anonymousApi();
    let calls = 0;
    server.use(
      http.post(LOGIN_URL, () => {
        calls += 1;
        return calls === 1 ? rateLimited('12') : HttpResponse.json({ next: 'verify' });
      }),
    );
    const user = userEvent.setup();

    await signIn(user);

    const alert = await screen.findByTestId('login-rate-limited');
    expect(alert).toHaveAttribute('role', 'alert');
    expect(alert).toHaveTextContent('Too many requests, try again in 12 seconds.');
    expect(screen.queryByTestId('login-locked')).not.toBeInTheDocument();
    expect(screen.getByTestId('login-email')).toHaveValue(OWNER_EMAIL);

    await user.click(screen.getByTestId('login-submit'));
    expect(await screen.findByTestId('two-factor-form')).toBeInTheDocument();
  });

  it('a 429 at the second step stays at the step, keeps the ticket and shows the Alert in Vietnamese', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'vi');
    anonymousApi();
    server.use(http.post(VERIFY_URL, () => rateLimited('30')));
    const user = userEvent.setup();
    await signIn(user);
    await user.type(await screen.findByTestId('two-factor-code'), APP_CODE);
    await user.click(screen.getByTestId('two-factor-submit'));

    const alert = await screen.findByTestId('two-factor-rate-limited');
    expect(alert).toHaveTextContent('Quá nhiều yêu cầu, thử lại sau 30 giây.');
    expect(screen.getByTestId('two-factor-form')).toBeInTheDocument();
    expect(screen.getByTestId('two-factor-code')).toHaveValue(APP_CODE);
  });

  it('a 429 at the start of the setup shows the Alert with a retry that asks again', async () => {
    anonymousApi('setup');
    let starts = 0;
    server.use(
      http.post(SETUP_START_URL, () => {
        starts += 1;
        return starts === 1 ? rateLimited('5') : HttpResponse.json(SETUP_KEY);
      }),
    );
    const user = userEvent.setup();

    await signIn(user);

    const alert = await screen.findByTestId('setup-rate-limited');
    expect(within(alert.parentElement as HTMLElement).getByText(/5 seconds/)).toBeInTheDocument();
    await user.click(screen.getByTestId('setup-retry'));
    expect(await screen.findByTestId('setup-step-key')).toBeInTheDocument();
  });

  it('a 423 whose body is not the API (an HTML page) is the "cannot reach" error, not a lock', async () => {
    anonymousApi();
    server.use(
      http.post(
        LOGIN_URL,
        () =>
          new HttpResponse('<html></html>', {
            status: 423,
            headers: { 'content-type': 'text/html' },
          }),
      ),
    );
    const user = userEvent.setup();

    await signIn(user);

    expect(await screen.findByTestId('login-network-error')).toBeInTheDocument();
    expect(screen.queryByTestId('login-locked')).not.toBeInTheDocument();
  });
});
