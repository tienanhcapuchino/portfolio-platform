import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, delay, http } from 'msw';
import { renderApp, submitAppCode } from '../support/render';
import {
  FAKE_PASSWORD,
  LOGIN_URL,
  OWNER_EMAIL,
  SESSION_BODY,
  SESSION_URL,
  VERIFY_URL,
  problem,
  server,
  signedOut,
} from '../support/server';

/**
 * The API of a visitor who is signed out until the second step succeeds: the password alone never
 * opens a session (BR19.1), so only the verify call flips the session.
 */
function loginFlow(login: Parameters<typeof http.post>[1]) {
  let signedIn = false;
  server.use(
    http.get(SESSION_URL, () =>
      signedIn ? HttpResponse.json(SESSION_BODY) : problem(401, 'unauthenticated'),
    ),
    http.post(LOGIN_URL, async (info) => login(info)),
    http.post(VERIFY_URL, () => {
      signedIn = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
}

async function fill(user: ReturnType<typeof userEvent.setup>, email: string, password: string) {
  if (email) {
    await user.type(await screen.findByTestId('login-email'), email);
  }
  if (password) {
    await user.type(await screen.findByTestId('login-password'), password);
  }
}

describe('login screen', () => {
  it('signs in with the email and password, then the second step, and opens the home page', async () => {
    const received: { body: unknown; admin: string | null }[] = [];
    loginFlow(async ({ request }) => {
      received.push({
        body: await request.json(),
        admin: request.headers.get('x-portfolio-admin'),
      });
      return HttpResponse.json({ next: 'verify' });
    });
    const user = userEvent.setup();
    renderApp('/login');

    await fill(user, OWNER_EMAIL, FAKE_PASSWORD);
    await user.click(screen.getByTestId('login-submit'));
    // The password alone opens no shell: the second step screen comes first (BR18.1, BR19.1).
    expect(await screen.findByTestId('two-factor-form')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-shell')).not.toBeInTheDocument();
    await submitAppCode(user);

    expect(await screen.findByTestId('home-greeting')).toHaveTextContent(OWNER_EMAIL);
    expect(received).toEqual([
      { body: { email: OWNER_EMAIL, password: FAKE_PASSWORD, turnstileToken: '' }, admin: '1' },
    ]);
  });

  it('stops empty fields in the browser, focuses the first one and sends nothing', async () => {
    const login = vi.fn(() => HttpResponse.json({ next: 'verify' }));
    server.use(signedOut, http.post(LOGIN_URL, login));
    const user = userEvent.setup();
    renderApp('/login');

    await user.click(await screen.findByTestId('login-submit'));

    expect(screen.getByTestId('login-email-error')).toHaveTextContent('Enter your email.');
    expect(screen.getByTestId('login-password-error')).toHaveTextContent('Enter your password.');
    expect(screen.getByTestId('login-email')).toHaveFocus();
    expect(screen.getByTestId('login-email')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('login-email')).toHaveAccessibleDescription('Enter your email.');

    await user.type(screen.getByTestId('login-email'), OWNER_EMAIL);
    await user.click(screen.getByTestId('login-submit'));

    expect(screen.getByTestId('login-password')).toHaveFocus();
    expect(screen.getByTestId('login-email-error')).toBeEmptyDOMElement();
    expect(login).not.toHaveBeenCalled();
  });

  it('shows one general message for a wrong login, keeps the email and clears the password', async () => {
    loginFlow(() => problem(401, 'invalid_credentials'));
    const user = userEvent.setup();
    renderApp('/login');

    await fill(user, OWNER_EMAIL, 'wrong-password');
    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('login-error')).toHaveTextContent(
      'The email or password is not correct.',
    );
    expect(screen.getByTestId('login-email')).toHaveValue(OWNER_EMAIL);
    expect(screen.getByTestId('login-password')).toHaveValue('');
    expect(screen.getByTestId('login-password')).toHaveFocus();
  });

  it('locks the button while it waits and sends one request however often it is clicked', async () => {
    const login = vi.fn();
    loginFlow(async () => {
      login();
      await delay(60);
      return HttpResponse.json({ next: 'verify' });
    });
    const user = userEvent.setup();
    renderApp('/login');
    await fill(user, OWNER_EMAIL, FAKE_PASSWORD);

    await user.click(screen.getByTestId('login-submit'));
    expect(screen.getByTestId('login-submit')).toBeDisabled();
    expect(screen.getByTestId('login-submit')).toHaveTextContent('Working…');
    await user.click(screen.getByTestId('login-submit'));
    await user.keyboard('{Enter}');

    await submitAppCode(user);
    expect(await screen.findByTestId('home-greeting')).toBeInTheDocument();
    expect(login).toHaveBeenCalledTimes(1);
  });

  it('says it cannot connect on a network error, keeps what was typed and retries only on request', async () => {
    let attempts = 0;
    loginFlow(() => {
      attempts += 1;
      return attempts === 1 ? HttpResponse.error() : HttpResponse.json({ next: 'verify' });
    });
    const user = userEvent.setup();
    renderApp('/login');
    await fill(user, OWNER_EMAIL, FAKE_PASSWORD);

    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('login-network-error')).toHaveTextContent(
      'Cannot reach the server',
    );
    expect(screen.getByTestId('login-email')).toHaveValue(OWNER_EMAIL);
    expect(attempts).toBe(1);

    await user.click(screen.getByTestId('login-retry'));

    await submitAppCode(user);
    expect(await screen.findByTestId('home-greeting')).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it.each([
    ['validation_failed', 422, 'Some details are not valid'],
    ['forbidden', 403, 'The request was refused.'],
    ['some_future_code', 400, 'Something went wrong.'],
  ])(
    'shows the dictionary text of the code %s and never the text of the API',
    async (code, status, text) => {
      loginFlow(() =>
        HttpResponse.json(
          { code, status, detail: 'SECRET-DETAIL-OF-THE-API', title: 'API title' },
          { status, headers: { 'content-type': 'application/problem+json' } },
        ),
      );
      const user = userEvent.setup();
      renderApp('/login');
      await fill(user, OWNER_EMAIL, FAKE_PASSWORD);

      await user.click(screen.getByTestId('login-submit'));

      const error = await screen.findByTestId('login-error');
      expect(error).toHaveTextContent(text);
      expect(document.body).not.toHaveTextContent('SECRET-DETAIL-OF-THE-API');
      // Only the invalid credentials clear the password.
      expect(screen.getByTestId('login-password')).toHaveValue(FAKE_PASSWORD);
    },
  );

  it('treats an error that is not the API as a connection problem', async () => {
    loginFlow(
      () =>
        new HttpResponse('<html>Bad gateway</html>', {
          status: 502,
          headers: { 'content-type': 'text/html' },
        }),
    );
    const user = userEvent.setup();
    renderApp('/login');
    await fill(user, OWNER_EMAIL, FAKE_PASSWORD);

    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('login-network-error')).toBeInTheDocument();
  });

  it('never writes the password anywhere in the browser', async () => {
    loginFlow(() => problem(401, 'invalid_credentials'));
    const user = userEvent.setup();
    renderApp('/login');
    await fill(user, OWNER_EMAIL, FAKE_PASSWORD);

    await user.click(screen.getByTestId('login-submit'));
    await screen.findByTestId('login-error');

    const stored =
      JSON.stringify({ ...window.localStorage }) + JSON.stringify({ ...window.sessionStorage });
    expect(stored).not.toContain(FAKE_PASSWORD);
    expect(document.cookie).not.toContain(FAKE_PASSWORD);
    expect(window.location.href).not.toContain(FAKE_PASSWORD);
    await waitFor(() => expect(screen.getByTestId('login-password')).toHaveValue(''));
  });
});
