import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { renderApp } from '../support/render';
import { problem, server } from '../support/server';
import { BASE, fakeContent, invalidBody, loc, profile, uuid } from './fakeContent';

const put = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

describe('the profile (BR5)', () => {
  it('shows the stored profile with both languages on their tabs, and has no Create and no Delete', async () => {
    fakeContent();
    const user = userEvent.setup();
    renderApp('/profile');

    expect(await screen.findByTestId('profile-name-input')).toHaveValue('Tien Anh');
    await user.click(screen.getByTestId('profile-tabs-vi'));
    expect(screen.getByTestId('profile-name-input')).toHaveValue('Tiến Anh');
    expect(screen.getByTestId('profile-summary-input')).toHaveValue('Về tôi');
    expect(
      screen.queryByRole('button', { name: /delete|create|publish/i }),
    ).not.toBeInTheDocument();
  });

  it('lists a link kind it does not know as it is, so the screen shows what is saved', async () => {
    fakeContent({
      profile: profile({
        links: [{ kind: 'mastodon', label: 'M', url: 'https://m.example.test/x', displayOrder: 0 }],
      }),
    });
    renderApp('/profile');

    expect(await screen.findByTestId('link-kind')).toHaveValue('mastodon');
  });

  it('opens from the sidebar', async () => {
    fakeContent();
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByTestId('sidebar-profile'));

    expect(await screen.findByTestId('profile-page')).toBeInTheDocument();
  });

  it('saves with the version it read, links in their order, and an empty label as nothing', async () => {
    const state = fakeContent();
    const user = userEvent.setup();
    renderApp('/profile');

    await user.type(await screen.findByTestId('profile-headline-input'), ' dev');
    await user.click(screen.getByTestId('link-add'));
    const rows = screen.getAllByTestId('link-row');
    await user.selectOptions(within(rows[1]!).getByTestId('link-kind'), 'Email');
    await user.type(within(rows[1]!).getByTestId('link-url'), 'mailto:me@example.test');
    await user.click(screen.getByTestId('profile-save'));

    await waitFor(() => expect(state.calls).toContain('update-profile'));
    expect(state.match.at(-1)).toBe('1');
    expect(state.bodies.at(-1)).toMatchObject({
      headline: { en: 'Backend dev', vi: 'Backend' },
      links: [
        { kind: 'Github', label: 'GH', url: 'https://github.com/x', displayOrder: 0 },
        { kind: 'Email', label: null, url: 'mailto:me@example.test', displayOrder: 1 },
      ],
      avatarMediaId: null,
    });
    await waitFor(() =>
      expect(screen.getByTestId('save-status')).toHaveAttribute('data-state', 'saved'),
    );
  });

  it('does not send a link whose address does not fit its kind, and says what it must look like', async () => {
    const state = fakeContent();
    const user = userEvent.setup();
    renderApp('/profile');

    await user.click(await screen.findByTestId('link-add'));
    const row = screen.getAllByTestId('link-row')[1]!;
    await user.selectOptions(within(row).getByTestId('link-kind'), 'Email');
    await user.type(within(row).getByTestId('link-url'), 'me@example.test');
    await user.click(screen.getByTestId('profile-save'));

    expect(within(row).getByTestId('link-url-error')).toHaveTextContent(
      'An email must start with mailto:',
    );
    expect(state.calls).not.toContain('update-profile');

    await user.selectOptions(within(row).getByTestId('link-kind'), 'Website');
    expect(within(row).getByTestId('link-url-error')).toHaveTextContent(
      'Enter a full http or https address',
    );
    await user.clear(within(row).getByTestId('link-url'));
    await user.type(within(row).getByTestId('link-url'), 'https://example.test/me');
    await user.click(screen.getByTestId('profile-save'));
    await waitFor(() => expect(state.calls).toContain('update-profile'));
  });

  it('moves and removes links with buttons', async () => {
    const state = fakeContent({
      profile: profile({
        links: [
          { kind: 'Github', label: 'GH', url: 'https://github.com/x', displayOrder: 0 },
          { kind: 'Website', label: 'Me', url: 'https://example.test', displayOrder: 1 },
          { kind: 'Other', label: null, url: 'https://other.test', displayOrder: 2 },
        ],
      }),
    });
    const user = userEvent.setup();
    renderApp('/profile');

    const rows = await screen.findAllByTestId('link-row');
    expect(within(rows[0]!).getByTestId('link-up')).toBeDisabled();
    expect(within(rows[2]!).getByTestId('link-down')).toBeDisabled();
    await user.click(within(rows[2]!).getByTestId('link-up'));
    await user.click(within(screen.getAllByTestId('link-row')[0]!).getByTestId('link-remove'));
    await user.click(screen.getByTestId('profile-save'));

    await waitFor(() => expect(state.calls).toContain('update-profile'));
    expect(
      (state.bodies.at(-1) as { links: { url: string; displayOrder: number }[] }).links,
    ).toEqual([
      expect.objectContaining({ url: 'https://other.test', displayOrder: 0 }),
      expect.objectContaining({ url: 'https://example.test', displayOrder: 1 }),
    ]);
  });

  it('requires the name in both languages: the error comes back under the language that lacks it', async () => {
    fakeContent();
    server.use(
      http.put(`${BASE}/profile`, () =>
        invalidBody([{ field: 'fullName', code: 'missing_field', lang: 'vi' }]),
      ),
    );
    const user = userEvent.setup();
    renderApp('/profile');

    await user.type(await screen.findByTestId('profile-headline-input'), '!');
    await user.click(screen.getByTestId('profile-save'));

    expect(await screen.findByTestId('profile-name-input-error')).toHaveTextContent('Required.');
    expect(screen.getByTestId('profile-tabs-vi')).toHaveAttribute('aria-selected', 'true');
  });

  it('says the summary limit is 5,000 characters', async () => {
    fakeContent();
    server.use(
      http.put(`${BASE}/profile`, () =>
        invalidBody([{ field: 'summary', code: 'too_long', lang: 'en' }]),
      ),
    );
    const user = userEvent.setup();
    renderApp('/profile');

    put(await screen.findByTestId('profile-summary-input'), 'x');
    await user.click(screen.getByTestId('profile-save'));

    expect(await screen.findByTestId('profile-summary-input-error')).toHaveTextContent(
      'At most 5,000 characters.',
    );
  });

  it('picks an avatar from the library and removes it', async () => {
    const state = fakeContent();
    server.use(
      http.get(`${BASE}/media`, () =>
        HttpResponse.json({
          items: [
            {
              id: uuid(900),
              fileName: 'me.png',
              publicPath: `/api/public/media/${uuid(900)}.webp`,
              contentType: 'image/webp',
              sizeBytes: 1,
              width: 1,
              height: 1,
              altVi: '',
              altEn: '',
              uploadedAt: '2026-12-12T00:00:00Z',
              usageCount: 0,
              usages: [],
            },
          ],
          page: 1,
          pageSize: 24,
          total: 1,
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp('/profile');

    expect(await screen.findByTestId('profile-avatar-none')).toBeInTheDocument();
    await user.click(screen.getByTestId('profile-avatar-choose'));
    await user.click(await screen.findByTestId('picker-item'));
    expect(screen.getByTestId('profile-avatar-image')).toBeInTheDocument();
    await user.click(screen.getByTestId('profile-save'));
    await waitFor(() => expect(state.profile.avatarMediaId).toBe(uuid(900)));

    await user.click(await screen.findByTestId('profile-avatar-remove'));
    expect(screen.getByTestId('profile-avatar-none')).toBeInTheDocument();
  });

  it('shows a conflict with the stored profile beside the text being written', async () => {
    const state = fakeContent();
    const user = userEvent.setup();
    renderApp('/profile');
    await user.type(await screen.findByTestId('profile-name-input'), ' Mine');
    state.profile = profile({ fullName: loc('Elsewhere', 'Nơi khác'), version: 4 });

    await user.click(screen.getByTestId('profile-save'));

    const dialog = await screen.findByRole('alertdialog', {
      name: 'The content was changed elsewhere',
    });
    expect(within(dialog).getAllByTestId('conflict-mine')[0]).toHaveTextContent('Tien Anh Mine');
    expect(within(dialog).getAllByTestId('conflict-theirs')[0]).toHaveTextContent('Elsewhere');
    await user.click(within(dialog).getByTestId('conflict-load'));
    await user.click(within(dialog).getByTestId('conflict-load-confirm'));
    expect(screen.getByTestId('profile-name-input')).toHaveValue('Elsewhere');
  });

  it('offers Try again when the profile does not load', async () => {
    fakeContent();
    server.use(http.get(`${BASE}/profile`, () => problem(503, 'internal_error'), { once: true }));
    const user = userEvent.setup();
    renderApp('/profile');

    await user.click(await screen.findByTestId('profile-retry'));

    expect(await screen.findByTestId('profile-name-input')).toHaveValue('Tien Anh');
  });
});
