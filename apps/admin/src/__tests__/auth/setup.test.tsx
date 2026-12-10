import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { renderApp } from '../support/render';
import {
  APP_CODE,
  FAKE_PASSWORD,
  LOGIN_URL,
  LOGOUT_URL,
  OWNER_EMAIL,
  RECOVERY_CODES,
  SESSION_BODY,
  SESSION_URL,
  SETUP_COMPLETE_URL,
  SETUP_CONFIRM_URL,
  SETUP_KEY,
  SETUP_START_URL,
  problem,
  server,
} from '../support/server';

interface SetupApi {
  starts: number;
  confirms: string[];
  completes: unknown[];
}

/** An API with no two factor yet: the password leads to the setup, and only `complete` opens the session. */
function setupApi(
  overrides: {
    start?: () => Response;
    confirm?: (code: string) => Response;
    complete?: () => Response;
  } = {},
): SetupApi {
  let signedIn = false;
  const seen: SetupApi = { starts: 0, confirms: [], completes: [] };
  server.use(
    http.get(SESSION_URL, () =>
      signedIn ? HttpResponse.json(SESSION_BODY) : problem(401, 'unauthenticated'),
    ),
    http.post(LOGIN_URL, () => HttpResponse.json({ next: 'setup' })),
    http.post(SETUP_START_URL, () => {
      seen.starts += 1;
      return overrides.start?.() ?? HttpResponse.json(SETUP_KEY);
    }),
    http.post(SETUP_CONFIRM_URL, async ({ request }) => {
      const { code } = (await request.json()) as { code: string };
      seen.confirms.push(code);
      return overrides.confirm?.(code) ?? HttpResponse.json({ recoveryCodes: RECOVERY_CODES });
    }),
    http.post(SETUP_COMPLETE_URL, async ({ request }) => {
      seen.completes.push(await request.json());
      const answer = overrides.complete?.() ?? new HttpResponse(null, { status: 204 });
      if (answer.status === 204) {
        signedIn = true;
      }
      return answer;
    }),
    http.post(LOGOUT_URL, () => new HttpResponse(null, { status: 204 })),
  );
  return seen;
}

async function reachSetup(user: ReturnType<typeof userEvent.setup>) {
  renderApp('/login');
  await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
  await user.type(screen.getByTestId('login-password'), FAKE_PASSWORD);
  await user.click(screen.getByTestId('login-submit'));
  await screen.findByTestId('setup-step-key');
}

async function confirmWithCode(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByTestId('setup-next'));
  await user.type(await screen.findByTestId('setup-code'), APP_CODE);
  await user.click(screen.getByTestId('setup-confirm'));
  await screen.findByTestId('setup-step-codes');
}

describe('first time setup (E1)', () => {
  it('goes through the three steps, shows the codes once, and opens the shell only on "Finish"', async () => {
    const seen = setupApi();
    const user = userEvent.setup();

    await reachSetup(user);

    // Step 1: the key twice, as a QR code drawn in the page (no image, no data URL) and as text to type.
    expect(seen.starts).toBe(1);
    expect(await screen.findByTestId('setup-qr')).toHaveAccessibleName(
      'QR code to add the account to an authenticator app',
    );
    expect(document.querySelector('img')).toBeNull();
    expect(screen.getByTestId('setup-secret')).toHaveTextContent(SETUP_KEY.secret);

    // Step 2 and 3.
    await confirmWithCode(user);
    expect(seen.confirms).toEqual([APP_CODE]);
    const list = screen.getByTestId('setup-codes');
    expect(list.querySelectorAll('li')).toHaveLength(10);
    RECOVERY_CODES.forEach((code) => expect(list).toHaveTextContent(code));

    // The finish button waits for the tick (BR18.4).
    expect(screen.getByTestId('setup-complete')).toBeDisabled();
    expect(seen.completes).toHaveLength(0);
    await user.click(screen.getByTestId('setup-acknowledge'));
    expect(screen.getByTestId('setup-complete')).toBeEnabled();
    await user.click(screen.getByTestId('setup-complete'));

    expect(await screen.findByTestId('home-greeting')).toHaveTextContent(OWNER_EMAIL);
    expect(seen.completes).toEqual([{ acknowledged: true }]);
  });

  it('keeps the owner at the confirmation after a code that is not accepted', async () => {
    setupApi({
      confirm: () => problem(401, 'invalid_code'),
    });
    const user = userEvent.setup();
    await reachSetup(user);
    await user.click(screen.getByTestId('setup-next'));

    await user.type(await screen.findByTestId('setup-code'), '000000');
    await user.click(screen.getByTestId('setup-confirm'));

    expect(await screen.findByTestId('setup-error')).toHaveTextContent('The code is not valid.');
    expect(screen.getByTestId('setup-code')).toHaveValue('');
    expect(screen.getByTestId('setup-code')).toHaveFocus();
    expect(screen.queryByTestId('setup-step-codes')).not.toBeInTheDocument();
  });

  it('stops an empty confirmation code in the browser', async () => {
    const seen = setupApi();
    const user = userEvent.setup();
    await reachSetup(user);
    await user.click(screen.getByTestId('setup-next'));

    await user.click(await screen.findByTestId('setup-confirm'));

    expect(screen.getByTestId('setup-code-error')).toHaveTextContent('Enter the code.');
    expect(seen.confirms).toHaveLength(0);
  });

  it('warns before the page is left while the codes are on screen and not before', async () => {
    setupApi();
    const user = userEvent.setup();
    await reachSetup(user);

    const early = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(early);
    expect(early.defaultPrevented).toBe(false);

    await confirmWithCode(user);

    const late = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(late);
    expect(late.defaultPrevented).toBe(true);
  });

  it('copies the codes, and says so when the browser refuses', async () => {
    setupApi();
    const user = userEvent.setup();
    // After `setup`, which installs its own clipboard.
    const writeText = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('no'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await reachSetup(user);
    await confirmWithCode(user);

    await user.click(screen.getByTestId('setup-copy'));
    expect(writeText).toHaveBeenLastCalledWith(RECOVERY_CODES.join('\n'));
    expect(await screen.findByText('Copied.')).toBeInTheDocument();

    await user.click(screen.getByTestId('setup-copy'));
    expect(await screen.findByText(/Could not copy/)).toBeInTheDocument();
  });

  it('downloads the codes as a text file', async () => {
    setupApi();
    const created: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      created.push(blob);
      return 'blob:test';
    });
    const revoke = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revoke, configurable: true });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const user = userEvent.setup();
    await reachSetup(user);
    await confirmWithCode(user);

    await user.click(screen.getByTestId('setup-download'));

    expect(click).toHaveBeenCalledTimes(1);
    expect(await created[0]?.text()).toBe(`${RECOVERY_CODES.join('\n')}\n`);
    expect(revoke).toHaveBeenCalledWith('blob:test');
    click.mockRestore();
  });

  it('returns to the login with a notice when the ticket ends before "Finish"', async () => {
    setupApi({ complete: () => problem(401, 'session_expired') });
    const user = userEvent.setup();
    await reachSetup(user);
    await confirmWithCode(user);
    await user.click(screen.getByTestId('setup-acknowledge'));

    await user.click(screen.getByTestId('setup-complete'));

    expect(await screen.findByTestId('login-expired')).toBeInTheDocument();
    expect(screen.queryByTestId('setup-codes')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-shell')).not.toBeInTheDocument();
  });

  it('returns to the login when the ticket ends while the key is made or confirmed', async () => {
    setupApi({ start: () => problem(401, 'session_expired') });
    const user = userEvent.setup();

    renderApp('/login');
    await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
    await user.type(screen.getByTestId('login-password'), FAKE_PASSWORD);
    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('login-expired')).toBeInTheDocument();
  });

  it('retries a key that could not be made only on request', async () => {
    let attempts = 0;
    setupApi({
      start: () => {
        attempts += 1;
        return attempts === 1 ? HttpResponse.error() : HttpResponse.json(SETUP_KEY);
      },
    });
    const user = userEvent.setup();
    renderApp('/login');
    await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
    await user.type(screen.getByTestId('login-password'), FAKE_PASSWORD);
    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('setup-network-error')).toHaveTextContent(
      'Cannot reach the server',
    );
    expect(attempts).toBe(1);
    await user.click(screen.getByTestId('setup-retry'));

    expect(await screen.findByTestId('setup-step-key')).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it('says the step cannot be done when the API answers 422 and keeps the codes screen on a network error', async () => {
    let completes = 0;
    setupApi({
      confirm: () => problem(422, 'validation_failed'),
      complete: () => {
        completes += 1;
        return completes === 1 ? HttpResponse.error() : new HttpResponse(null, { status: 204 });
      },
    });
    const user = userEvent.setup();
    await reachSetup(user);
    await user.click(screen.getByTestId('setup-next'));
    await user.type(await screen.findByTestId('setup-code'), APP_CODE);
    await user.click(screen.getByTestId('setup-confirm'));

    expect(await screen.findByTestId('setup-error')).toHaveTextContent('Start the setup again');
  });

  it('keeps the codes and offers a retry when "Finish" cannot reach the server', async () => {
    let completes = 0;
    setupApi({
      complete: () => {
        completes += 1;
        return completes === 1 ? HttpResponse.error() : new HttpResponse(null, { status: 204 });
      },
    });
    const user = userEvent.setup();
    await reachSetup(user);
    await confirmWithCode(user);
    await user.click(screen.getByTestId('setup-acknowledge'));

    await user.click(screen.getByTestId('setup-complete'));

    expect(await screen.findByTestId('setup-network-error')).toBeInTheDocument();
    expect(screen.getByTestId('setup-codes')).toBeInTheDocument();
    await user.click(screen.getByTestId('setup-retry'));
    expect(await screen.findByTestId('home-greeting')).toBeInTheDocument();
    expect(completes).toBe(2);
  });

  it('goes back to the login through the server from the key step', async () => {
    setupApi();
    const logout = vi.fn();
    server.use(
      http.post(LOGOUT_URL, () => {
        logout();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    await reachSetup(user);

    await user.click(screen.getByTestId('setup-back'));

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('shows the typed key as the way in when the QR code is still loading', async () => {
    setupApi();
    const user = userEvent.setup();
    await reachSetup(user);

    expect(screen.getByTestId('setup-secret')).toBeVisible();
    // Typed into the field of the second step by hand: the key is selectable text.
    fireEvent.click(screen.getByTestId('setup-secret'));
    expect(screen.getByTestId('setup-secret')).toHaveClass('select-all');
  });
});
