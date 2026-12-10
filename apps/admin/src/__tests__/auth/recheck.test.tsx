import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { renderApp } from '../support/render';
import {
  LOGOUT_URL,
  OWNER_EMAIL,
  SESSION_BODY,
  SESSION_URL,
  problem,
  server,
} from '../support/server';

let now = 1_000_000;

beforeEach(() => {
  now = 1_000_000;
  vi.spyOn(Date, 'now').mockImplementation(() => now);
});

afterEach(() => {
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
  vi.restoreAllMocks();
});

function tabShows(state: 'visible' | 'hidden' = 'visible') {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

/** A session API that counts its calls and lets a test choose the answer of the next one. */
function sessionApi(answers: (call: number) => Response | Promise<Response>) {
  const state = { calls: 0 };
  server.use(
    http.get(SESSION_URL, () => {
      state.calls += 1;
      return answers(state.calls);
    }),
  );
  return state;
}

const ok = () => HttpResponse.json(SESSION_BODY);

describe('the check when the tab shows again (BR30.2)', () => {
  it('does nothing while nobody is signed in', async () => {
    const api = sessionApi(() => problem(401, 'unauthenticated'));
    renderApp('/login');
    await screen.findByTestId('login-form');

    now += 60_000;
    tabShows();

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(api.calls).toBe(1);
  });

  it('checks once when the tab shows after 30 seconds and not more often', async () => {
    const api = sessionApi(ok);
    renderApp('/');
    await screen.findByTestId('home-greeting');
    expect(api.calls).toBe(1);

    now += 10_000;
    tabShows();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(api.calls).toBe(1);

    now += 21_000;
    tabShows();
    await waitFor(() => expect(api.calls).toBe(2));

    now += 5_000;
    tabShows();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(api.calls).toBe(2);
  });

  it('does not check while the tab is hidden', async () => {
    const api = sessionApi(ok);
    renderApp('/');
    await screen.findByTestId('home-greeting');

    now += 60_000;
    tabShows('hidden');

    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(api.calls).toBe(1);
  });

  it('sends the owner to L1 with a toast when the session has expired', async () => {
    const api = sessionApi((call) => (call === 1 ? ok() : problem(401, 'session_expired')));
    renderApp('/');
    await screen.findByTestId('home-greeting');

    now += 31_000;
    tabShows();

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    expect(screen.getByTestId('toast')).toHaveTextContent(
      'Your session has expired. Sign in again.',
    );
    expect(api.calls).toBe(2);
  });

  it('leaves the screen alone when the check fails on the network or with a 5xx', async () => {
    const api = sessionApi((call) =>
      call === 2 ? HttpResponse.error() : call === 3 ? problem(500, 'internal_error') : ok(),
    );
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderApp('/');
    await screen.findByTestId('home-greeting');

    now += 31_000;
    tabShows();
    await waitFor(() => expect(api.calls).toBe(2));
    now += 31_000;
    tabShows();
    await waitFor(() => expect(api.calls).toBe(3));

    expect(screen.getByTestId('home-greeting')).toHaveTextContent(OWNER_EMAIL);
    expect(screen.queryByTestId('toast')).not.toBeInTheDocument();
    expect(screen.queryByTestId('home-load-failed')).not.toBeInTheDocument();
    error.mockRestore();
  });

  it('asks only once while the first check is still running', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const api = sessionApi(async (call) => {
      if (call === 2) {
        await gate;
      }
      return ok();
    });
    renderApp('/');
    await screen.findByTestId('home-greeting');

    now += 31_000;
    tabShows();
    await waitFor(() => expect(api.calls).toBe(2));
    now += 31_000;
    tabShows();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(api.calls).toBe(2);

    release();
    await waitFor(() => expect(screen.getByTestId('home-greeting')).toBeInTheDocument());
  });

  it('drops a late answer that comes after the owner signed out', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    sessionApi(async (call) => {
      if (call === 2) {
        await gate;
        return problem(401, 'session_expired');
      }
      return ok();
    });
    server.use(http.post(LOGOUT_URL, () => new HttpResponse(null, { status: 204 })));
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('home-greeting');

    now += 31_000;
    tabShows();
    await user.click(screen.getByTestId('account-menu-button'));
    await user.click(screen.getByTestId('logout-button'));
    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    release();
    await new Promise((resolve) => setTimeout(resolve, 50));

    const toasts = screen.getAllByTestId('toast');
    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toHaveTextContent('You have been signed out.');
  });

  it('has no timer that calls the API while the tab stands still', async () => {
    const api = sessionApi(ok);
    renderApp('/');
    await screen.findByTestId('home-greeting');
    // Only after the page settled: the wait helpers of the test library use a timer of their own.
    const interval = vi.spyOn(window, 'setInterval');
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(interval).not.toHaveBeenCalled();
    expect(api.calls).toBe(1);
  });

  it('refreshes the details of the session when the check answers ok', async () => {
    sessionApi((call) =>
      HttpResponse.json({
        ...SESSION_BODY,
        recoveryCodesRemaining: call === 1 ? 5 : 1,
        twoFactorEnabled: true,
      }),
    );
    renderApp('/');
    await screen.findByTestId('home-greeting');

    now += 31_000;
    tabShows();

    await waitFor(() => expect(screen.getByTestId('recovery-warning')).toBeInTheDocument());
  });
});
