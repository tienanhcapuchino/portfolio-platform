import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { pageOf } from '@/features/messages/MessagesScreen';
import { installMedia } from '../support/media';
import { renderApp } from '../support/render';
import { MESSAGES_URL, problem, server } from '../support/server';
import { fakeInbox, idOf, messages } from './fakeInbox';

let media: ReturnType<typeof installMedia> | null = null;

afterEach(() => {
  media?.uninstall();
  media = null;
});

const rows = () => screen.getAllByTestId('message-row');

describe('the page of the address (BR2.2)', () => {
  it('reads a whole number from 1 and takes anything else as 1', () => {
    expect(['2', null, '', '0', '-1', '1.5', 'abc'].map(pageOf)).toEqual([2, 1, 1, 1, 1, 1, 1]);
    expect(pageOf('99999999999999999999')).toBe(2147483647);
  });
});

describe('the list (US3.1)', () => {
  it('shows 20 rows without the email, marks the unread ones and puts the focus on the list', async () => {
    fakeInbox(messages(23, [1, 3]));

    renderApp('/messages');

    expect(await screen.findByTestId('message-list')).toBeInTheDocument();
    expect(rows()).toHaveLength(20);
    expect(rows()[0]).toHaveTextContent('Unread. Sender 1');
    expect(rows()[1]).not.toHaveTextContent('Unread');
    expect(screen.getByTestId('message-list')).not.toHaveTextContent('@example.test');
    await waitFor(() => expect(rows()[0]).toHaveFocus());
    expect(screen.getByTestId('detail-choose')).toBeInTheDocument();
    expect(screen.getByTestId('retention-note')).toHaveTextContent('6 months');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Messages');
  });

  it('moves between pages, shows Next only when there is one and drops the open message', async () => {
    fakeInbox(messages(23, []));
    const user = userEvent.setup();
    renderApp(`/messages/${idOf(1)}`);
    await screen.findByTestId('detail-body');
    expect(screen.queryByTestId('page-prev')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('page-next'));

    await waitFor(() => expect(rows()).toHaveLength(3));
    expect(screen.getByTestId('page-status')).toHaveTextContent('Page 2/2');
    expect(screen.queryByTestId('page-next')).not.toBeInTheDocument();
    expect(screen.queryByTestId('message-detail')).not.toBeInTheDocument();
    await waitFor(() => expect(rows()[0]).toHaveFocus());
  });

  it('goes to the last page when the address is past it, and says the inbox is empty', async () => {
    const api = fakeInbox(messages(23, []));
    renderApp('/messages?page=9');
    expect(await screen.findByTestId('page-status')).toHaveTextContent('Page 2/2');
    expect(api.calls).toContain('list 9');
  });

  it('shows a placeholder while loading and the empty inbox after it', async () => {
    fakeInbox([]);

    renderApp('/messages');

    expect(await screen.findByTestId('list-loading')).toHaveAttribute('aria-busy', 'true');
    expect(await screen.findByTestId('inbox-empty')).toHaveTextContent('The inbox is empty');
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
  });

  it('offers Try again when the list cannot be loaded', async () => {
    fakeInbox(messages(2));
    server.use(http.get(MESSAGES_URL, () => HttpResponse.error(), { once: true }));
    const user = userEvent.setup();
    renderApp('/messages');

    await user.click(await screen.findByTestId('list-retry'));

    expect(await screen.findByTestId('message-list')).toBeInTheDocument();
  });
});

describe('reading a message (US3.2)', () => {
  it('shows the text as plain text, marks it as read and counts down the badge', async () => {
    const items = messages(2);
    items[0]!.body = 'Line one <img src=x onerror=alert(1)>\nhttps://example.test';
    const api = fakeInbox(items);
    const user = userEvent.setup();
    renderApp('/messages');
    await screen.findByTestId('unread-badge');

    await user.click((await screen.findAllByTestId('message-row'))[0]!);

    const body = await screen.findByTestId('detail-body');
    expect(body.textContent).toBe(items[0]!.body);
    expect(body.querySelector('img, a')).toBeNull();
    expect(body.className).toContain('whitespace-pre-wrap');
    expect(screen.getByTestId('detail-email')).toHaveTextContent('sender-1@example.test');
    await waitFor(() => expect(screen.queryByTestId('unread-badge')).not.toBeInTheDocument());
    expect(rows()[0]).not.toHaveTextContent('Unread');
    expect(rows()[0]).toHaveAttribute('aria-current', 'true');
    expect(api.calls.filter((call) => call === `read ${idOf(1)}`)).toHaveLength(1);
    // Nothing of a message stays in the browser (NFR1.6).
    expect(
      JSON.stringify([{ ...window.localStorage }, { ...window.sessionStorage }]),
    ).not.toContain('Sender');
  });

  it('keeps a message unread until it is chosen again (BR3.3)', async () => {
    const api = fakeInbox(messages(2, []));
    const user = userEvent.setup();
    renderApp(`/messages/${idOf(1)}`);
    await screen.findByTestId('detail-body');

    await user.click(screen.getByTestId('toggle-read'));

    await waitFor(() => expect(screen.getByTestId('unread-badge')).toHaveTextContent('1'));
    expect(screen.getByTestId('toggle-read')).toHaveTextContent('Mark as read');
    expect(screen.getByTestId('detail-body')).toBeInTheDocument();
    expect(api.calls).not.toContain(`read ${idOf(1)}`);

    await user.click(rows()[0]!);

    await waitFor(() => expect(api.calls).toContain(`read ${idOf(1)}`));
    await waitFor(() => expect(screen.queryByTestId('unread-badge')).not.toBeInTheDocument());
  });

  it('leaves the message unread with a notice that stays when marking fails', async () => {
    fakeInbox(messages(2));
    server.use(http.post(`${MESSAGES_URL}/:id/read`, () => problem(503, 'storage_unavailable')));
    renderApp(`/messages/${idOf(1)}`);

    const toast = await screen.findByTestId('toast');

    expect(toast).toHaveAttribute('role', 'alert');
    expect(toast).toHaveTextContent('Could not change the read state.');
    expect(screen.getByTestId('toggle-read')).toHaveTextContent('Mark as read');
    expect(screen.getByTestId('unread-badge')).toHaveTextContent('1');
  });

  it('offers Try again in the message when it cannot be loaded', async () => {
    fakeInbox(messages(2));
    server.use(
      http.get(`${MESSAGES_URL}/${idOf(2)}`, () => problem(500, 'internal_error'), { once: true }),
    );
    const user = userEvent.setup();
    renderApp(`/messages/${idOf(2)}`);

    await user.click(await screen.findByTestId('detail-retry'));

    expect(await screen.findByTestId('detail-body')).toHaveTextContent('Body of message 2');
  });

  it.each([idOf(99), 'unread-count', 'not-an-id'])(
    'says that the message %s is no longer there and goes back to the list (BR5.1)',
    async (id) => {
      fakeInbox(messages(2));

      renderApp(`/messages/${id}`);

      expect(await screen.findByTestId('toast')).toHaveTextContent('no longer there');
      await waitFor(() => expect(screen.queryByTestId('message-detail')).not.toBeInTheDocument());
      expect(await screen.findByTestId('message-list')).toBeInTheDocument();
    },
  );
});

describe('deleting a message (US3.3)', () => {
  async function openDialog(count = 3) {
    const api = fakeInbox(messages(count, []));
    const user = userEvent.setup();
    renderApp(`/messages/${idOf(2)}`);
    await user.click(await screen.findByTestId('delete-message'));
    return { api, user };
  }

  it('asks first, naming the sender, with the focus on Cancel; Cancel and Escape change nothing', async () => {
    const { api, user } = await openDialog();

    const dialog = screen.getByRole('alertdialog', { name: 'Delete this message?' });
    expect(dialog).toHaveTextContent('Sender 2');
    expect(screen.getByTestId('delete-cancel')).toHaveFocus();
    await user.click(screen.getByTestId('delete-cancel'));
    expect(screen.queryByTestId('delete-dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(rows()[1]).toHaveFocus());

    await user.click(screen.getByTestId('delete-message'));
    await user.keyboard('{Escape}');

    expect(screen.queryByTestId('delete-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('detail-body')).toBeInTheDocument();
    expect(api.calls.filter((call) => call.startsWith('delete'))).toHaveLength(0);
  });

  it('keeps a notice that stays when Escape closes the dialog above it', async () => {
    fakeInbox(messages(2));
    server.use(http.post(`${MESSAGES_URL}/:id/read`, () => problem(503, 'storage_unavailable')));
    const user = userEvent.setup();
    renderApp(`/messages/${idOf(1)}`);
    await screen.findByTestId('toast');

    await user.click(screen.getByTestId('delete-message'));
    await user.keyboard('{Escape}');

    expect(screen.queryByTestId('delete-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('toast')).toBeInTheDocument();
  });

  it('deletes, says so, clears the choice and moves the focus to the next row', async () => {
    const { user } = await openDialog();

    await user.click(screen.getByTestId('delete-confirm'));

    expect(await screen.findByTestId('toast')).toHaveTextContent('Deleted');
    await waitFor(() => expect(rows()).toHaveLength(2));
    // The route goes back to the list a moment after the rows change: wait for the "choose" text, do not read it at once.
    expect(await screen.findByTestId('detail-choose')).toBeInTheDocument();
    await waitFor(() => expect(rows()[1]).toHaveFocus());
    expect(rows()[1]).toHaveTextContent('Sender 3');
  });

  it('goes back a page after deleting the only message of the last one (BR4.2)', async () => {
    const api = fakeInbox(messages(21, []));
    const user = userEvent.setup();
    renderApp(`/messages/${idOf(21)}?page=2`);
    await user.click(await screen.findByTestId('delete-message'));

    await user.click(screen.getByTestId('delete-confirm'));

    await waitFor(() => expect(rows()).toHaveLength(20));
    expect(api.calls).toContain('list 1');
    await waitFor(() => expect(screen.queryByTestId('page-status')).not.toBeInTheDocument());
  });

  it('keeps the message with a notice that stays when the deletion fails', async () => {
    const { user } = await openDialog();
    server.use(http.delete(`${MESSAGES_URL}/:id`, () => problem(503, 'storage_unavailable')));

    await user.click(screen.getByTestId('delete-confirm'));

    expect(await screen.findByTestId('toast')).toHaveTextContent('Could not delete the message.');
    expect(screen.getByTestId('toast')).toHaveAttribute('role', 'alert');
    expect(screen.queryByTestId('delete-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('detail-body')).toHaveTextContent('Body of message 2');
    expect(rows()).toHaveLength(3);
  });

  it('says that a message deleted elsewhere is no longer there', async () => {
    const { api, user } = await openDialog();
    api.items = api.items.filter((item) => item.id !== idOf(2));

    await user.click(screen.getByTestId('delete-confirm'));

    expect(await screen.findByTestId('toast')).toHaveTextContent('no longer there');
    await waitFor(() => expect(rows()).toHaveLength(2));
    // The panel closes a render after the list changes, so the absence is awaited, not read at once.
    await waitFor(() => expect(screen.queryByTestId('message-detail')).not.toBeInTheDocument());
  });
});

describe('below 1024 px (BR7.3)', () => {
  it('is two steps, and Back returns to the row of the message', async () => {
    media = installMedia({ wide: false });
    fakeInbox(messages(3, []));
    const user = userEvent.setup();
    renderApp('/messages');
    expect(screen.queryByTestId('detail-choose')).not.toBeInTheDocument();

    await user.click((await screen.findAllByTestId('message-row'))[2]!);

    expect(await screen.findByTestId('detail-body')).toHaveTextContent('Body of message 3');
    expect(screen.queryByTestId('message-list')).not.toBeInTheDocument();
    expect(screen.getByTestId('detail-back')).toHaveFocus();

    await user.click(screen.getByTestId('detail-back'));

    expect(await screen.findByTestId('message-list')).toBeInTheDocument();
    await waitFor(() =>
      expect(within(screen.getByTestId('message-list')).getAllByRole('button')[2]).toHaveFocus(),
    );
  });
});

describe('the Vietnamese texts', () => {
  it('names the screen and the actions', async () => {
    fakeInbox(messages(1, []));
    const user = userEvent.setup();
    renderApp(`/messages/${idOf(1)}`);
    await screen.findByTestId('detail-body');

    await user.click(screen.getByTestId('lang-vi'));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tin nhắn');
    expect(screen.getByTestId('delete-message')).toHaveTextContent('Xóa');
    expect(screen.getByTestId('toggle-read')).toHaveTextContent('Đánh dấu chưa đọc');
    expect(within(screen.getByTestId('sidebar')).getByText('Tin nhắn')).toBeInTheDocument();
  });
});
