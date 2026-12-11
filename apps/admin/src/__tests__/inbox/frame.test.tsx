import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { installMedia } from '../support/media';
import { renderApp } from '../support/render';
import { MESSAGES_URL, SESSION_URL, UNREAD_COUNT_URL, problem, server } from '../support/server';
import { fakeInbox, idOf, messages } from './fakeInbox';

let media: ReturnType<typeof installMedia> | null = null;

afterEach(() => {
  media?.uninstall();
  media = null;
});

function unreadIs(count: number) {
  server.use(http.get(UNREAD_COUNT_URL, () => HttpResponse.json({ count })));
}

describe('the unread badge in the frame (BR7.1)', () => {
  it.each([
    [3, '3'],
    [99, '99'],
    [100, '99+'],
  ])(
    'shows %i unread messages as %s beside Messages, with a text for readers',
    async (count, shown) => {
      fakeInbox([]);
      unreadIs(count);
      renderApp('/');

      const badge = await screen.findByTestId('unread-badge');

      expect(screen.getByTestId('sidebar-messages')).toContainElement(badge);
      expect(within(badge).getByText(shown)).toHaveAttribute('aria-hidden', 'true');
      expect(badge).toHaveTextContent(`${shown} unread message(s)`);
    },
  );

  it('shows none at 0, and none without a notice when the number cannot be read', async () => {
    const api = fakeInbox([]);
    let calls = 0;
    server.use(
      http.get(UNREAD_COUNT_URL, () => {
        calls += 1;
        return problem(503, 'storage_unavailable');
      }),
    );
    renderApp('/');
    await screen.findByTestId('home-greeting');

    await waitFor(() => expect(calls).toBe(1));
    expect(screen.queryByTestId('unread-badge')).not.toBeInTheDocument();
    expect(screen.queryByTestId('toast')).not.toBeInTheDocument();
    expect(api.calls).not.toContain('list 1');
  });

  it('is on the menu button too below 1024 px, and choosing Messages closes the drawer', async () => {
    media = installMedia({ wide: false });
    fakeInbox(messages(2));
    const user = userEvent.setup();
    renderApp('/');
    const menu = await screen.findByTestId('menu-button');
    await waitFor(() => expect(within(menu).getByTestId('unread-badge')).toBeInTheDocument());

    await user.click(menu);
    await user.click(within(screen.getByTestId('drawer')).getByTestId('sidebar-messages'));

    expect(screen.queryByTestId('drawer')).not.toBeInTheDocument();
    expect(await screen.findByTestId('message-list')).toBeInTheDocument();
  });

  it('keeps the number it had when a later read of it fails', async () => {
    fakeInbox(messages(3, [2, 3]));
    let calls = 0;
    server.use(
      http.get(UNREAD_COUNT_URL, () => {
        calls += 1;
        return calls === 1 ? HttpResponse.json({ count: 2 }) : problem(500, 'internal_error');
      }),
    );
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('unread-badge');

    await user.click(screen.getByTestId('sidebar-messages'));
    await screen.findByTestId('message-list');

    await waitFor(() => expect(calls).toBe(2));
    expect(screen.getByTestId('unread-badge')).toHaveTextContent('2');
    expect(screen.getByTestId('sidebar-messages')).toHaveAttribute('aria-current', 'page');
  });
});

describe('a session that ended (BR1.1, NFR10.4)', () => {
  it('goes to the login with one toast when several calls answer 401 at once', async () => {
    let signedOut = false;
    fakeInbox(messages(2));
    const refuse = () => {
      signedOut = true;
      return problem(401, 'session_expired');
    };
    server.use(
      http.get(UNREAD_COUNT_URL, refuse),
      http.get(MESSAGES_URL, refuse),
      http.get(`${MESSAGES_URL}/:id`, refuse),
    );

    renderApp(`/messages/${idOf(1)}`);

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    expect(signedOut).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getAllByTestId('toast')).toHaveLength(1);
    expect(screen.getByTestId('toast')).toHaveTextContent('Your session has expired.');
  });

  it.each([
    [500, 'internal_error'],
    [503, 'storage_unavailable'],
  ])('stays signed in on a %i, with a way to try again', async (status, code) => {
    fakeInbox(messages(2));
    let sessionCalls = 0;
    server.use(
      http.get(SESSION_URL, () => {
        sessionCalls += 1;
        return HttpResponse.json({
          email: 'owner@example.test',
          expiresAt: '2026-12-16T09:00:00Z',
        });
      }),
      http.get(MESSAGES_URL, () => problem(status, code)),
      http.get(UNREAD_COUNT_URL, () => problem(status, code)),
    );

    renderApp('/messages');

    expect(await screen.findByTestId('list-error')).toBeInTheDocument();
    expect(screen.queryByTestId('login-form')).not.toBeInTheDocument();
    expect(sessionCalls).toBe(1);
  });

  it('does not end the session for a 401 page that is not the API', async () => {
    fakeInbox(messages(2));
    server.use(http.get(MESSAGES_URL, () => new HttpResponse('<html></html>', { status: 401 })));

    renderApp('/messages');

    expect(await screen.findByTestId('list-error')).toBeInTheDocument();
    expect(screen.getByTestId('admin-shell')).toBeInTheDocument();
  });
});
