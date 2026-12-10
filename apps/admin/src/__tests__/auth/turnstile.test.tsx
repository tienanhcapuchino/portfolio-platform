import { screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { TURNSTILE_SCRIPT_URL, resetTurnstileLoader } from '@/features/auth/TurnstileWidget';
import { installFakeTurnstile, TOKEN_MARKER } from '../support/fakeTurnstile';
import type { FakeTurnstile } from '../support/fakeTurnstile';
import { TEST_SITE_KEY, renderApp } from '../support/render';
import {
  FAKE_PASSWORD,
  LOGIN_URL,
  OWNER_EMAIL,
  problem,
  server,
  signedOut,
} from '../support/server';

let turnstile: FakeTurnstile;

beforeEach(() => {
  resetTurnstileLoader();
  turnstile = installFakeTurnstile();
  server.use(signedOut);
});

afterEach(() => {
  turnstile.uninstall();
  resetTurnstileLoader();
  document.head.querySelectorAll('script').forEach((script) => script.remove());
  vi.restoreAllMocks();
});

async function openLogin() {
  const user = userEvent.setup();
  renderApp('/login', undefined, { turnstileSiteKey: TEST_SITE_KEY });
  await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
  await user.type(screen.getByTestId('login-password'), FAKE_PASSWORD);
  await waitFor(() => expect(turnstile.rendered.length).toBeGreaterThan(0));
  return user;
}

describe('the bot check on L1', () => {
  it('draws the widget with the site key and keeps the button locked until there is a token', async () => {
    await openLogin();

    expect(turnstile.current().options.sitekey).toBe(TEST_SITE_KEY);
    expect(screen.getByTestId('login-submit')).toBeDisabled();

    turnstile.solve();
    await waitFor(() => expect(screen.getByTestId('login-submit')).toBeEnabled());
  });

  it('gives the widget container a group role, so its accessible name is allowed (axe aria-prohibited-attr)', async () => {
    await openLogin();

    const container = screen.getByTestId('turnstile-container');
    expect(container).toHaveAttribute('role', 'group');
    expect(container).toHaveAttribute('aria-label');
    expect(container.getAttribute('aria-label')).not.toBe('');
  });

  it('sends the token with the login and nothing else about it', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(LOGIN_URL, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ next: 'verify' });
      }),
    );
    const user = await openLogin();
    turnstile.solve();
    await waitFor(() => expect(screen.getByTestId('login-submit')).toBeEnabled());

    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('two-factor-form')).toBeInTheDocument();
    expect(bodies).toEqual([
      { email: OWNER_EMAIL, password: FAKE_PASSWORD, turnstileToken: TOKEN_MARKER },
    ]);
    // L1 is gone, so is its widget.
    expect(turnstile.rendered.every((widget) => widget.removed)).toBe(true);
  });

  it('shows the turnstile_failed alert, resets the widget and locks the button again', async () => {
    server.use(http.post(LOGIN_URL, () => problem(403, 'turnstile_failed')));
    const user = await openLogin();
    turnstile.solve();
    await waitFor(() => expect(screen.getByTestId('login-submit')).toBeEnabled());

    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('login-error')).toHaveTextContent(
      'The bot check did not pass',
    );
    expect(turnstile.resets).toEqual([turnstile.current().id]);
    expect(screen.getByTestId('login-submit')).toBeDisabled();
  });

  it('keeps a 403 forbidden of the CSRF check apart from turnstile_failed', async () => {
    server.use(http.post(LOGIN_URL, () => problem(403, 'forbidden')));
    const user = await openLogin();
    turnstile.solve();
    await waitFor(() => expect(screen.getByTestId('login-submit')).toBeEnabled());

    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('login-error')).toHaveTextContent('The request was refused.');
  });

  it.each([
    ['401', () => problem(401, 'invalid_credentials')],
    [
      '423',
      () =>
        HttpResponse.json(
          { code: 'account_locked' },
          {
            status: 423,
            headers: { 'content-type': 'application/problem+json', 'retry-after': '60' },
          },
        ),
    ],
    ['429', () => new HttpResponse(null, { status: 429, headers: { 'retry-after': '5' } })],
    ['500', () => problem(500, 'internal_error')],
  ])('resets the widget after a %s, because the token is spent', async (_name, answer) => {
    server.use(http.post(LOGIN_URL, answer));
    const user = await openLogin();
    turnstile.solve();
    await waitFor(() => expect(screen.getByTestId('login-submit')).toBeEnabled());

    await user.click(screen.getByTestId('login-submit'));

    await waitFor(() => expect(turnstile.resets.length).toBe(1));
    await waitFor(() => expect(screen.getByTestId('login-submit')).toBeDisabled());
  });

  it.each([
    ['expires', (t: FakeTurnstile) => t.expire()],
    ['reports an error', (t: FakeTurnstile) => t.fail()],
    ['times out', (t: FakeTurnstile) => t.timeout()],
  ])('locks the button again when the widget %s', async (_name, play) => {
    await openLogin();
    turnstile.solve();
    await waitFor(() => expect(screen.getByTestId('login-submit')).toBeEnabled());

    play(turnstile);

    await waitFor(() => expect(screen.getByTestId('login-submit')).toBeDisabled());
  });

  it('draws the widget again when the theme or the language changes, and removes the old one', async () => {
    const user = await openLogin();
    const first = turnstile.current();
    expect(first.options.theme).toBe('light');

    await user.click(screen.getByTestId('lang-vi'));

    await waitFor(() => expect(turnstile.rendered.length).toBe(2));
    expect(first.id).not.toBe(turnstile.current().id);
    expect(turnstile.rendered[0]?.removed).toBe(true);
    expect(turnstile.current().options.language).toBe('vi');
    expect(screen.getByTestId('login-submit')).toBeDisabled();
  });

  it('draws no widget and leaves the button free when the site key is empty', async () => {
    const user = userEvent.setup();
    renderApp('/login');
    await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);

    expect(screen.queryByTestId('turnstile')).not.toBeInTheDocument();
    expect(screen.getByTestId('login-submit')).toBeEnabled();
    expect(turnstile.rendered).toHaveLength(0);
  });

  it('shows an alert with a reload button when the script cannot load, and tries again', async () => {
    turnstile.uninstall();
    const user = userEvent.setup();
    renderApp('/login', undefined, { turnstileSiteKey: TEST_SITE_KEY });
    await screen.findByTestId('login-email');

    const script = await waitFor(() => {
      const found = document.head.querySelector<HTMLScriptElement>(
        'script[src^="https://challenges.cloudflare.com/"]',
      );
      expect(found).not.toBeNull();
      return found!;
    });
    expect(script.src).toBe(TURNSTILE_SCRIPT_URL);
    act(() => void script.dispatchEvent(new Event('error')));

    expect(await screen.findByTestId('turnstile-load-failed')).toHaveTextContent(
      'could not be loaded',
    );
    expect(screen.getByTestId('login-submit')).toBeDisabled();

    turnstile = installFakeTurnstile();
    await user.click(screen.getByTestId('turnstile-reload'));

    await waitFor(() => expect(turnstile.rendered).toHaveLength(1));
    expect(screen.queryByTestId('turnstile-load-failed')).not.toBeInTheDocument();
  });

  it('shows a failed load that ends without a widget as the same alert', async () => {
    turnstile.uninstall();
    renderApp('/login', undefined, { turnstileSiteKey: TEST_SITE_KEY });
    await screen.findByTestId('login-email');
    const script = await waitFor(() => {
      const found = document.head.querySelector<HTMLScriptElement>(
        'script[src^="https://challenges.cloudflare.com/"]',
      );
      expect(found).not.toBeNull();
      return found!;
    });

    act(() => void script.dispatchEvent(new Event('load')));

    expect(await screen.findByTestId('turnstile-load-failed')).toBeInTheDocument();
  });

  it('writes the token, the email, the password and the codes nowhere in the console', async () => {
    const calls: unknown[][] = [];
    for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
        calls.push(args);
      });
    }
    server.use(http.post(LOGIN_URL, () => problem(403, 'turnstile_failed')));
    const user = await openLogin();
    turnstile.solve();
    await waitFor(() => expect(screen.getByTestId('login-submit')).toBeEnabled());
    await user.click(screen.getByTestId('login-submit'));
    await screen.findByTestId('login-error');

    const text = JSON.stringify(calls);
    for (const marker of [TOKEN_MARKER, OWNER_EMAIL, FAKE_PASSWORD]) {
      expect(text).not.toContain(marker);
    }
  });
});
