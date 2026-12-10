import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, delay, http } from 'msw';
import { renderApp, submitAppCode } from '../support/render';
import {
  OWNER_EMAIL,
  SESSION_BODY,
  SESSION_URL,
  VERIFY_URL,
  problem,
  server,
} from '../support/server';

const LOGOUT_URL = '*/api/admin/auth/logout';

describe('admin shell', () => {
  it('greets the account by its email under a header with the logo, the language switch and the account menu', async () => {
    server.use(http.get(SESSION_URL, () => HttpResponse.json(SESSION_BODY)));

    renderApp('/');

    expect(await screen.findByTestId('home-greeting')).toHaveTextContent(`Hello, ${OWNER_EMAIL}`);
    expect(screen.getByTestId('admin-logo')).toHaveTextContent('Portfolio admin');
    expect(screen.getByTestId('lang-switch')).toBeInTheDocument();
    expect(screen.getByTestId('account-menu-button')).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows a waiting area while the account details load, with the header already usable', async () => {
    let sessionCalls = 0;
    server.use(
      http.get(SESSION_URL, async () => {
        sessionCalls += 1;
        if (sessionCalls === 1) {
          return problem(401, 'unauthenticated');
        }
        await delay(80);
        return HttpResponse.json(SESSION_BODY);
      }),
      http.post('*/api/admin/auth/login', () => HttpResponse.json({ next: 'verify' })),
      http.post(VERIFY_URL, () => new HttpResponse(null, { status: 204 })),
    );
    const user = userEvent.setup();
    renderApp('/login');
    await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
    await user.type(screen.getByTestId('login-password'), 'x');

    await user.click(screen.getByTestId('login-submit'));
    await submitAppCode(user);

    expect(await screen.findByTestId('home-loading')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByTestId('account-menu-button')).toBeEnabled();
    expect(await screen.findByTestId('home-greeting')).toBeInTheDocument();
  });

  it('opens and closes the account menu', async () => {
    server.use(http.get(SESSION_URL, () => HttpResponse.json(SESSION_BODY)));
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('home-greeting');

    await user.click(screen.getByTestId('account-menu-button'));
    expect(screen.getByTestId('account-menu')).toBeInTheDocument();
    expect(screen.getByTestId('account-menu-button')).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByTestId('account-menu-button'));
    expect(screen.queryByTestId('account-menu')).not.toBeInTheDocument();
  });

  it('signs out through the server, then shows the login with a short notice', async () => {
    let calls = 0;
    let header: string | null = null;
    server.use(
      http.get(SESSION_URL, () => HttpResponse.json(SESSION_BODY)),
      http.post(LOGOUT_URL, ({ request }) => {
        calls += 1;
        header = request.headers.get('x-portfolio-admin');
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('home-greeting');

    await user.click(screen.getByTestId('account-menu-button'));
    await user.click(screen.getByTestId('logout-button'));

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    expect(screen.getByTestId('login-notice')).toHaveTextContent('You have been signed out.');
    expect(calls).toBe(1);
    expect(header).toBe('1');
  });

  it('stays in the shell and says so when the server could not end the session', async () => {
    server.use(
      http.get(SESSION_URL, () => HttpResponse.json(SESSION_BODY)),
      http.post(LOGOUT_URL, () => problem(500, 'internal_error')),
    );
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('home-greeting');

    await user.click(screen.getByTestId('account-menu-button'));
    await user.click(screen.getByTestId('logout-button'));

    expect(await screen.findByTestId('logout-error')).toHaveTextContent('Could not sign out.');
    expect(screen.getByTestId('admin-shell')).toBeInTheDocument();
    expect(screen.getByTestId('logout-button')).toBeEnabled();
  });
});
