import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { renderApp } from '../support/render';
import { problem, server } from '../support/server';
import { BASE, fakeContent, fakePreview, loc, page, published, uuid } from './fakeContent';

beforeEach(() => {
  fakePreview();
});

const open = (index = 1) => `/pages/${uuid(200 + index)}`;
const put = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

describe('the policy pages (BR8)', () => {
  it('lists the fixed pages with the state of both languages, and has no Create and no Delete', async () => {
    fakeContent({ pages: [page(1, { publication: published({ vi: 'Draft' }) }), page(2)] });
    renderApp('/pages');

    const rows = await screen.findAllByTestId('page-row');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByTestId('page-title')).toHaveAttribute(
      'href',
      `/pages/${uuid(201)}`,
    );
    expect(within(rows[0]!).getByTestId('page-slug')).toHaveTextContent('privacy');
    expect(within(rows[0]!).getByTestId('page-en')).toHaveTextContent('Published');
    expect(within(rows[0]!).getByTestId('page-vi')).toHaveTextContent('Draft');
    expect(screen.queryByRole('button', { name: /new|create|delete/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /new|create/i })).not.toBeInTheDocument();
  });

  it('says there are no pages, and offers Try again when the list does not load', async () => {
    fakeContent({ pages: [] });
    server.use(http.get(`${BASE}/pages`, () => problem(503, 'internal_error'), { once: true }));
    const user = userEvent.setup();
    renderApp('/pages');

    await user.click(await screen.findByTestId('pages-retry'));

    expect(await screen.findByTestId('pages-empty')).toBeInTheDocument();
  });

  it('opens from the sidebar', async () => {
    fakeContent({ pages: [page(1)] });
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByTestId('sidebar-pages'));

    expect(await screen.findByTestId('pages-table')).toBeInTheDocument();
  });

  it('shows the slug but never lets it be edited, and saves title and text with the version', async () => {
    const state = fakeContent({ pages: [page(1)] });
    const user = userEvent.setup();
    renderApp(open());

    const slug = await screen.findByTestId('page-slug-input');
    expect(slug).toHaveValue('privacy');
    expect(slug).toHaveAttribute('readonly');
    expect(
      screen.getByText('The slug of a policy page is fixed and cannot be changed.'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('page-cover')).not.toBeInTheDocument();

    await user.type(screen.getByTestId('page-title-input'), '!');
    put(screen.getByTestId('page-body-text'), 'New policy');
    await user.click(screen.getByTestId('page-save'));

    await waitFor(() => expect(state.calls).toContain(`update-page ${uuid(201)}`));
    expect(state.match.at(-1)).toBe('1');
    expect(state.pages[0]!.title.en).toBe('Privacy!');
    expect(state.pages[0]!.body.en).toBe('New policy');
    expect(state.pages[0]!.body.vi).toBe('Chính sách 1');
  });

  it('publishes a language that has a title and text, with no summary asked for (BR2.1)', async () => {
    const state = fakeContent({
      pages: [page(1, { title: loc('Privacy', ''), body: loc('Text', 'Chữ') })],
    });
    const user = userEvent.setup();
    renderApp(open());

    await user.click(await screen.findByTestId('page-publish'));
    const dialog = screen.getByRole('dialog', { name: 'Publish' });
    expect(within(dialog).getByTestId('publish-status-en')).toHaveTextContent('✓ Ready');
    expect(within(dialog).getByTestId('publish-status-vi')).toHaveTextContent('Missing: Title');
    await user.click(within(dialog).getByTestId('publish-confirm'));

    await waitFor(() => expect(state.calls).toContain(`publish-page ${uuid(201)}`));
    expect(state.bodies.at(-1)).toEqual({ languages: ['en'] });
    expect(await screen.findByTestId('editor-state-en')).toHaveTextContent('Published since');
  });

  it('shows a conflict, then loads the stored page', async () => {
    const state = fakeContent({ pages: [page(1)] });
    const user = userEvent.setup();
    renderApp(open());
    await user.type(await screen.findByTestId('page-title-input'), ' mine');
    state.pages[0]!.title = loc('Elsewhere', 'Nơi khác');
    state.pages[0]!.version = 3;

    await user.click(screen.getByTestId('page-save'));
    const dialog = await screen.findByRole('alertdialog', {
      name: 'The content was changed elsewhere',
    });
    expect(within(dialog).getAllByTestId('conflict-theirs')[0]).toHaveTextContent('Elsewhere');
    await user.click(within(dialog).getByTestId('conflict-load'));
    await user.click(within(dialog).getByTestId('conflict-load-confirm'));

    expect(screen.getByTestId('page-title-input')).toHaveValue('Elsewhere');
  });

  it('shows an error under the title in the language it belongs to', async () => {
    fakeContent({ pages: [page(1)] });
    server.use(
      http.put(`${BASE}/pages/:id`, () =>
        Response.json(
          {
            type: 'x',
            title: 'x',
            status: 422,
            code: 'validation_failed',
            traceId: 't',
            errors: [{ field: 'title', code: 'too_long', lang: 'vi' }],
          },
          { status: 422, headers: { 'content-type': 'application/problem+json' } },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp(open());

    await user.type(await screen.findByTestId('page-title-input'), '!');
    await user.click(screen.getByTestId('page-save'));

    expect(await screen.findByTestId('page-title-input-error')).toHaveTextContent(
      'At most 120 characters.',
    );
    expect(screen.getByTestId('page-tabs-vi')).toHaveAttribute('aria-selected', 'true');
  });

  it('says a page that is not there does not exist', async () => {
    fakeContent({ pages: [] });
    renderApp(open(9));

    expect(await screen.findByTestId('editor-failed')).toHaveTextContent(
      'This page does not exist.',
    );
  });
});
