import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { createAuthApi } from '@/features/auth/authApi';
import { renderApp, submitAppCode } from '../support/render';
import {
  LOGIN_URL,
  OWNER_EMAIL,
  SESSION_BODY,
  SESSION_URL,
  VERIFY_URL,
  problem,
  server,
  signedIn,
  signedOut,
} from '../support/server';

describe('session gate', () => {
  it('sends a visitor with no cookie from any page to the login', async () => {
    server.use(signedOut);

    renderApp('/anything/else');

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-shell')).not.toBeInTheDocument();
  });

  it('sends a visitor whose session ended to the login as well', async () => {
    server.use(http.get(SESSION_URL, () => problem(401, 'session_expired')));

    renderApp('/');

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
  });

  it('waits for the first answer of the API before it shows anything', async () => {
    server.use(signedIn);

    renderApp('/');

    expect(screen.getByTestId('session-checking')).toBeInTheDocument();
    expect(await screen.findByTestId('home-greeting')).toBeInTheDocument();
  });

  it('opens the home page for a signed in visitor and keeps them off the login', async () => {
    server.use(signedIn);

    renderApp('/login');

    expect(await screen.findByTestId('home-greeting')).toHaveTextContent(OWNER_EMAIL);
    expect(screen.queryByTestId('login-form')).not.toBeInTheDocument();
  });

  it('shows the "not enabled" screen, with no form, for a JSON 404', async () => {
    server.use(http.get(SESSION_URL, () => problem(404, 'not_found')));

    renderApp('/');

    expect(await screen.findByTestId('login-not-enabled')).toHaveTextContent('not enabled');
    expect(screen.queryByTestId('login-form')).not.toBeInTheDocument();
    expect(screen.queryByTestId('api-unreachable-retry')).not.toBeInTheDocument();
  });

  it('says it cannot reach the API for HTML, a server error or a network error, and retries on request', async () => {
    const answers = [
      () =>
        new HttpResponse('<!doctype html><title>admin</title>', {
          headers: { 'content-type': 'text/html' },
        }),
      () => new HttpResponse('boom', { status: 500 }),
      () => HttpResponse.error(),
      () => HttpResponse.json(SESSION_BODY),
    ];
    let calls = 0;
    server.use(http.get(SESSION_URL, () => answers[Math.min(calls++, answers.length - 1)]()));
    const user = userEvent.setup();
    renderApp('/');

    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(await screen.findByTestId('api-unreachable')).toHaveTextContent(
        'Cannot reach the API',
      );
      expect(screen.queryByTestId('login-form')).not.toBeInTheDocument();
      await user.click(screen.getByTestId('api-unreachable-retry'));
    }

    expect(await screen.findByTestId('home-greeting')).toBeInTheDocument();
    expect(calls).toBe(4);
  });

  it('asks the API for the session with the admin header', async () => {
    let header: string | null = null;
    server.use(
      http.get(SESSION_URL, ({ request }) => {
        header = request.headers.get('x-portfolio-admin');
        return HttpResponse.json(SESSION_BODY);
      }),
    );

    renderApp('/');
    await screen.findByTestId('home-greeting');

    expect(header).toBe('1');
  });

  it('opens the shell at once after a login and keeps it when the account details fail to load', async () => {
    let sessionCalls = 0;
    server.use(
      http.get(SESSION_URL, () => {
        sessionCalls += 1;
        if (sessionCalls === 1) {
          return problem(401, 'unauthenticated');
        }
        return sessionCalls === 2
          ? new HttpResponse('boom', { status: 500 })
          : HttpResponse.json(SESSION_BODY);
      }),
      http.post(LOGIN_URL, () => HttpResponse.json({ next: 'verify' })),
      http.post(VERIFY_URL, () => new HttpResponse(null, { status: 204 })),
    );
    const user = userEvent.setup();
    renderApp('/login');
    await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
    await user.type(screen.getByTestId('login-password'), 'x');

    await user.click(screen.getByTestId('login-submit'));
    await submitAppCode(user);

    expect(await screen.findByTestId('home-load-failed')).toBeInTheDocument();
    expect(screen.getByTestId('admin-shell')).toBeInTheDocument();
    await user.click(screen.getByTestId('account-menu-button'));
    expect(screen.getByTestId('logout-button')).toBeEnabled();

    await user.click(screen.getByTestId('home-retry'));

    expect(await screen.findByTestId('home-greeting')).toHaveTextContent(OWNER_EMAIL);
  });

  it('goes back to the login when the session ends while the account details load', async () => {
    let sessionCalls = 0;
    server.use(
      http.get(SESSION_URL, () =>
        ++sessionCalls === 1 ? problem(401, 'unauthenticated') : problem(401, 'session_expired'),
      ),
      http.post(LOGIN_URL, () => HttpResponse.json({ next: 'verify' })),
      http.post(VERIFY_URL, () => new HttpResponse(null, { status: 204 })),
    );
    const user = userEvent.setup();
    renderApp('/login');
    await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
    await user.type(screen.getByTestId('login-password'), 'x');

    await user.click(screen.getByTestId('login-submit'));
    await submitAppCode(user);

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-shell')).not.toBeInTheDocument();
  });

  it('shows the "not enabled" screen when the API switches the login off after a login', async () => {
    let sessionCalls = 0;
    server.use(
      http.get(SESSION_URL, () =>
        ++sessionCalls === 1 ? problem(401, 'unauthenticated') : problem(404, 'not_found'),
      ),
      http.post(LOGIN_URL, () => HttpResponse.json({ next: 'verify' })),
      http.post(VERIFY_URL, () => new HttpResponse(null, { status: 204 })),
    );
    const user = userEvent.setup();
    renderApp('/login');
    await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
    await user.type(screen.getByTestId('login-password'), 'x');

    await user.click(screen.getByTestId('login-submit'));
    await submitAppCode(user);

    expect(await screen.findByTestId('login-not-enabled')).toBeInTheDocument();
  });
});

describe('auth calls', () => {
  // Made inside each test: the client takes the fetch of the moment, which is the mock server's.
  const makeApi = () => createAuthApi({ apiUrl: '/', turnstileSiteKey: '' });

  it('reads the session, a 401 code and the other answers', async () => {
    const api = makeApi();
    server.use(http.get(SESSION_URL, () => HttpResponse.json(SESSION_BODY)));
    expect(await api.getSession()).toEqual({ kind: 'ok', session: SESSION_BODY });

    server.use(http.get(SESSION_URL, () => problem(401, 'session_expired')));
    expect(await api.getSession()).toEqual({ kind: 'unauthenticated', code: 'session_expired' });

    server.use(http.get(SESSION_URL, () => new HttpResponse('no', { status: 401 })));
    expect(await api.getSession()).toEqual({ kind: 'unreachable' });

    server.use(
      http.get(
        SESSION_URL,
        () => new HttpResponse('<html>', { status: 404, headers: { 'content-type': 'text/html' } }),
      ),
    );
    expect(await api.getSession()).toEqual({ kind: 'unreachable' });
  });

  it('answers a login with an ok, a code or unreachable', async () => {
    const api = makeApi();
    server.use(http.post(LOGIN_URL, () => HttpResponse.json({ next: 'later' })));
    expect(await api.login('a@example.test', 'x', '')).toEqual({ kind: 'unreachable' });

    server.use(http.post(LOGIN_URL, () => problem(422, 'validation_failed')));
    expect(await api.login('a@example.test', 'x', '')).toEqual({
      kind: 'rejected',
      code: 'validation_failed',
    });

    server.use(http.post(LOGIN_URL, () => HttpResponse.json({ code: 5 }, { status: 400 })));
    expect(await api.login('a@example.test', 'x', '')).toEqual({ kind: 'unreachable' });

    // Never `session`: the password step only ever leads to the second step or the setup (BR19.1).
    server.use(http.post(LOGIN_URL, () => HttpResponse.json({ next: 'session' })));
    expect(await api.login('a@example.test', 'x', '')).toEqual({ kind: 'unreachable' });
    server.use(http.post(LOGIN_URL, () => HttpResponse.json({ next: 'verify' })));
    expect(await api.login('a@example.test', 'x', '')).toEqual({ kind: 'ok', next: 'verify' });
    server.use(http.post(LOGIN_URL, () => HttpResponse.json({ next: 'setup' })));
    expect(await api.login('a@example.test', 'x', '')).toEqual({ kind: 'ok', next: 'setup' });
  });

  it('tells a turnstile_failed 403 from the forbidden 403 of the CSRF check', async () => {
    const api = makeApi();
    server.use(http.post(LOGIN_URL, () => problem(403, 'turnstile_failed')));
    expect(await api.login('a@example.test', 'x', 'token')).toEqual({ kind: 'turnstile-failed' });

    server.use(http.post(LOGIN_URL, () => problem(403, 'forbidden')));
    expect(await api.login('a@example.test', 'x', 'token')).toEqual({
      kind: 'rejected',
      code: 'forbidden',
    });

    // A 403 that is not JSON is not the API's answer.
    server.use(http.post(LOGIN_URL, () => new HttpResponse('no', { status: 403 })));
    expect(await api.login('a@example.test', 'x', 'token')).toEqual({ kind: 'unreachable' });
  });

  it('answers a logout with ok only for a 204', async () => {
    const api = makeApi();
    server.use(http.post('*/api/admin/auth/logout', () => new HttpResponse(null, { status: 204 })));
    expect(await api.logout()).toEqual({ kind: 'ok' });

    server.use(http.post('*/api/admin/auth/logout', () => problem(403, 'forbidden')));
    expect(await api.logout()).toEqual({ kind: 'failed' });

    server.use(http.post('*/api/admin/auth/logout', () => HttpResponse.error()));
    expect(await api.logout()).toEqual({ kind: 'failed' });
  });
});
