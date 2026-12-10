import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, delay, http } from 'msw';
import { renderApp, submitAppCode } from '../support/render';
import {
  APP_CODE,
  FAKE_PASSWORD,
  LOGIN_URL,
  LOGOUT_URL,
  OWNER_EMAIL,
  SESSION_BODY,
  SESSION_URL,
  VERIFY_URL,
  problem,
  server,
} from '../support/server';

type VerifyBody = { kind: string; code: string };

/** An API that wants the second step: the session exists only after a verify that answers 204. */
function secondStepApi(verify?: Parameters<typeof http.post>[1]) {
  let signedIn = false;
  const received: { body: VerifyBody; admin: string | null }[] = [];
  server.use(
    http.get(SESSION_URL, () =>
      signedIn ? HttpResponse.json(SESSION_BODY) : problem(401, 'unauthenticated'),
    ),
    http.post(LOGIN_URL, () => HttpResponse.json({ next: 'verify' })),
    http.post(VERIFY_URL, async (info) => {
      received.push({
        body: (await info.request.clone().json()) as VerifyBody,
        admin: info.request.headers.get('x-portfolio-admin'),
      });
      if (verify) {
        const answer = await verify(info);
        if (answer instanceof Response && answer.status === 204) {
          signedIn = true;
        }
        return answer;
      }
      signedIn = true;
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(LOGOUT_URL, () => new HttpResponse(null, { status: 204 })),
  );
  return received;
}

async function reachSecondStep(user: ReturnType<typeof userEvent.setup>) {
  renderApp('/login');
  await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
  await user.type(screen.getByTestId('login-password'), FAKE_PASSWORD);
  await user.click(screen.getByTestId('login-submit'));
  await screen.findByTestId('two-factor-form');
}

describe('second step (L2)', () => {
  it('opens after the password, takes the focus and opens the home page for a right app code', async () => {
    const received = secondStepApi();
    const user = userEvent.setup();

    await reachSecondStep(user);

    expect(screen.getByTestId('two-factor-code')).toHaveFocus();
    expect(screen.getByTestId('two-factor-code')).toHaveAttribute('autocomplete', 'one-time-code');
    await submitAppCode(user);

    expect(await screen.findByTestId('home-greeting')).toHaveTextContent(OWNER_EMAIL);
    expect(received).toEqual([{ body: { kind: 'totp', code: APP_CODE }, admin: '1' }]);
  });

  it('shows one general message for a code that is not accepted, empties the field and stays', async () => {
    secondStepApi(() => problem(401, 'invalid_code'));
    const user = userEvent.setup();
    await reachSecondStep(user);

    await submitAppCode(user, '000000');

    expect(await screen.findByTestId('two-factor-error')).toHaveTextContent(
      'The code is not valid.',
    );
    expect(screen.getByTestId('two-factor-code')).toHaveValue('');
    expect(screen.getByTestId('two-factor-code')).toHaveFocus();
    expect(screen.getByTestId('two-factor-form')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/already used|replay/i);
  });

  it('switches to a recovery code, moves the focus, announces it and sends kind recovery', async () => {
    const received = secondStepApi();
    const user = userEvent.setup();
    await reachSecondStep(user);

    await user.click(screen.getByTestId('two-factor-switch'));

    expect(screen.getByTestId('two-factor-announcement')).toHaveTextContent(
      'Switched to a recovery code.',
    );
    expect(screen.getByTestId('two-factor-code')).toHaveFocus();
    expect(screen.getByLabelText('Recovery code')).toBeInTheDocument();
    await user.type(screen.getByTestId('two-factor-code'), 'ABCDE-FGHJK{Enter}');

    expect(await screen.findByTestId('home-greeting')).toBeInTheDocument();
    expect(received[0]?.body).toEqual({ kind: 'recovery', code: 'ABCDE-FGHJK' });
  });

  it('switches back to the app code and announces that as well', async () => {
    secondStepApi();
    const user = userEvent.setup();
    await reachSecondStep(user);

    await user.click(screen.getByTestId('two-factor-switch'));
    await user.click(screen.getByTestId('two-factor-switch'));

    expect(screen.getByTestId('two-factor-announcement')).toHaveTextContent(
      'Switched to the app code.',
    );
    expect(screen.getByLabelText('Code from your authenticator app')).toBeInTheDocument();
  });

  it('locks the button while it waits and sends the code once however often it is sent', async () => {
    const calls = vi.fn();
    secondStepApi(async () => {
      calls();
      await delay(60);
      return new HttpResponse(null, { status: 204 });
    });
    const user = userEvent.setup();
    await reachSecondStep(user);
    await user.type(screen.getByTestId('two-factor-code'), APP_CODE);

    await user.click(screen.getByTestId('two-factor-submit'));
    expect(screen.getByTestId('two-factor-submit')).toBeDisabled();
    expect(screen.getByTestId('two-factor-submit')).toHaveTextContent('Verifying…');
    await user.keyboard('{Enter}');

    expect(await screen.findByTestId('home-greeting')).toBeInTheDocument();
    expect(calls).toHaveBeenCalledTimes(1);
  });

  it('stops an empty code in the browser and sends nothing', async () => {
    const received = secondStepApi();
    const user = userEvent.setup();
    await reachSecondStep(user);

    await user.click(screen.getByTestId('two-factor-submit'));

    expect(screen.getByTestId('two-factor-code-error')).toHaveTextContent('Enter the code.');
    expect(screen.getByTestId('two-factor-code')).toHaveFocus();
    expect(received).toHaveLength(0);
  });

  it('returns to the login with a notice and no password when the ticket has ended', async () => {
    secondStepApi(() => problem(401, 'session_expired'));
    const user = userEvent.setup();
    await reachSecondStep(user);

    await submitAppCode(user);

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    expect(screen.getByTestId('login-expired')).toHaveTextContent(
      'Verification timed out. Sign in again.',
    );
    expect(screen.getByTestId('login-password')).toHaveValue('');
    expect(screen.queryByTestId('admin-shell')).not.toBeInTheDocument();
  });

  it('goes back to the login through the server and shows no sign out notice', async () => {
    secondStepApi();
    const logout = vi.fn();
    server.use(
      http.post(LOGOUT_URL, () => {
        logout();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    await reachSecondStep(user);

    await user.click(screen.getByTestId('two-factor-back'));

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    expect(logout).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('login-notice')).not.toBeInTheDocument();
    expect(screen.queryByTestId('login-expired')).not.toBeInTheDocument();
  });

  it('says it cannot connect on a network error, keeps the code and retries only on request', async () => {
    let attempts = 0;
    const received = secondStepApi(() => {
      attempts += 1;
      return attempts === 1 ? HttpResponse.error() : new HttpResponse(null, { status: 204 });
    });
    const user = userEvent.setup();
    await reachSecondStep(user);

    await submitAppCode(user);

    expect(await screen.findByTestId('two-factor-network-error')).toHaveTextContent(
      'Cannot reach the server',
    );
    expect(screen.getByTestId('two-factor-code')).toHaveValue(APP_CODE);
    expect(attempts).toBe(1);

    await user.click(screen.getByTestId('two-factor-retry'));

    expect(await screen.findByTestId('home-greeting')).toBeInTheDocument();
    expect(received).toHaveLength(2);
  });

  it('shows the dictionary text for another code of the API and never the text of the API', async () => {
    secondStepApi(() =>
      HttpResponse.json(
        { code: 'forbidden', status: 403, detail: 'SECRET-DETAIL-OF-THE-API' },
        { status: 403, headers: { 'content-type': 'application/problem+json' } },
      ),
    );
    const user = userEvent.setup();
    await reachSecondStep(user);

    await submitAppCode(user);

    expect(await screen.findByTestId('two-factor-error')).toHaveTextContent(
      'The request was refused.',
    );
    expect(document.body).not.toHaveTextContent('SECRET-DETAIL-OF-THE-API');
  });

  it('shows the login, not the second step, when the page is loaded again in the middle of a login', async () => {
    const verify = vi.fn();
    server.use(
      http.get(SESSION_URL, () => problem(401, 'unauthenticated')),
      http.post(VERIFY_URL, verify),
    );

    renderApp('/login');

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    expect(screen.queryByTestId('two-factor-form')).not.toBeInTheDocument();
    expect(verify).not.toHaveBeenCalled();
  });

  it('keeps every other page behind the login while the second step is open', async () => {
    secondStepApi();
    const user = userEvent.setup();
    await reachSecondStep(user);

    expect(screen.queryByTestId('admin-shell')).not.toBeInTheDocument();
    expect(screen.queryByTestId('home-greeting')).not.toBeInTheDocument();
  });
});
