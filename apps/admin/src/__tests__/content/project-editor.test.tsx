import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { renderApp } from '../support/render';
import { problem, server } from '../support/server';
import {
  BASE,
  conflictBody,
  fakeContent,
  fakePreview,
  invalidBody,
  loc,
  project,
  published,
  uuid,
} from './fakeContent';

beforeEach(() => {
  fakePreview();
});

const open = (index = 1) => `/projects/${uuid(100 + index)}`;

/** Types without the per-key cost of `user.type` for long text: one change event with the whole value. */
const put = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

describe('creating a project', () => {
  it('makes the slug from the English title, then from the Vietnamese one, and creates', async () => {
    const state = fakeContent();
    const user = userEvent.setup();
    renderApp('/projects/new');

    const title = await screen.findByTestId('project-title-input');
    await user.type(title, 'Hello Wörld 2');
    expect(screen.getByTestId('project-slug-input')).toHaveValue('hello-world-2');

    await user.click(screen.getByTestId('project-tabs-vi'));
    put(screen.getByTestId('project-title-input'), 'Xin chào');
    // The English title still names the slug.
    expect(screen.getByTestId('project-slug-input')).toHaveValue('hello-world-2');
    await user.click(screen.getByTestId('project-tabs-en'));
    put(screen.getByTestId('project-summary-input'), 'A summary');
    put(screen.getByTestId('project-body-text'), 'Body text');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain('create-project'));
    expect(state.bodies.at(-1)).toMatchObject({
      slug: 'hello-world-2',
      title: { en: 'Hello Wörld 2', vi: 'Xin chào' },
      summary: { en: 'A summary', vi: null },
    });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Hello Wörld 2' }),
    ).toBeInTheDocument();
  });

  it('names the slug from the Vietnamese title when the English one is empty, without accents', async () => {
    fakeContent();
    const user = userEvent.setup();
    renderApp('/projects/new');
    await user.click(await screen.findByTestId('project-tabs-vi'));

    put(screen.getByTestId('project-title-input'), 'Đường đến Sài Gòn');

    expect(screen.getByTestId('project-slug-input')).toHaveValue('duong-den-sai-gon');
  });

  it('stops making the slug once the owner types one', async () => {
    fakeContent();
    const user = userEvent.setup();
    renderApp('/projects/new');
    const slug = await screen.findByTestId('project-slug-input');

    await user.type(slug, 'mine');
    put(screen.getByTestId('project-title-input'), 'Another');

    expect(slug).toHaveValue('mine');
  });
});

describe('editing a project', () => {
  it('shows the stored text, says when it is not saved and saves with the version it read', async () => {
    const state = fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());

    const title = await screen.findByTestId('project-title-input');
    expect(title).toHaveValue('Project 1');
    expect(screen.getByTestId('save-status')).toHaveAttribute('data-state', 'clean');
    expect(screen.getByTestId('project-save')).toBeDisabled();

    await user.type(title, '!');
    expect(screen.getByTestId('save-status')).toHaveTextContent('Not saved');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() =>
      expect(screen.getByTestId('save-status')).toHaveTextContent(
        'Saved. The public page updates in a few seconds.',
      ),
    );
    expect(state.match.at(-1)).toBe('1');
    expect(state.projects[0]!.version).toBe(2);

    await user.type(screen.getByTestId('project-title-input'), '?');
    await user.click(screen.getByTestId('project-save'));
    await waitFor(() => expect(state.projects[0]!.version).toBe(3));
    expect(state.match.at(-1)).toBe('2');
  });

  it('edits one language and leaves the other as it was (BR1.3)', async () => {
    const state = fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());

    await user.type(await screen.findByTestId('project-title-input'), ' EN');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    expect(state.projects[0]!.title).toEqual({ en: 'Project 1 EN', vi: 'Dự án 1' });
    await user.click(screen.getByTestId('project-tabs-vi'));
    expect(screen.getByTestId('project-title-input')).toHaveValue('Dự án 1');
  });

  it('locks the slug once a language was published, and keeps it locked after taking it down', async () => {
    fakeContent({
      projects: [
        project(1, {
          publication: {
            vi: 'draft',
            en: 'draft',
            viFirstPublishedAt: null,
            enFirstPublishedAt: '2026-12-01T00:00:00Z',
          },
        }),
      ],
    });
    renderApp(open());

    const slug = await screen.findByTestId('project-slug-input');
    expect(slug).toBeDisabled();
    expect(screen.getByTestId('project-slug-hint')).toHaveTextContent('The slug is locked');
  });

  it('counts characters and marks a tab that is not complete with text, not only a colour', async () => {
    fakeContent({
      projects: [
        project(1, { summary: loc('s', null), body: loc('b', 'b'), title: loc('t', 't') }),
      ],
    });
    renderApp(open());

    expect(await screen.findByTestId('project-title-input-count')).toHaveTextContent(
      '1 / 120 characters',
    );
    expect(screen.getByTestId('project-summary-input-count')).toHaveTextContent(
      '1 / 300 characters',
    );
    expect(
      within(screen.getByTestId('project-tabs-vi')).getByText('(incomplete or has an error)'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('project-tabs-en')).queryByText('(incomplete or has an error)'),
    ).toBeNull();
  });

  it('moves between the tabs with the arrow keys', async () => {
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());
    const english = await screen.findByTestId('project-tabs-en');

    english.focus();
    await user.keyboard('{ArrowRight}');

    expect(screen.getByTestId('project-tabs-vi')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('project-tabs-vi')).toHaveFocus();
    expect(screen.getByTestId('project-title-input')).toHaveValue('Dự án 1');
  });

  it('shows the error under the field and in the language it belongs to (422)', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(
      http.put(`${BASE}/projects/:id`, () =>
        invalidBody([{ field: 'title', code: 'too_long', lang: 'vi' }]),
      ),
    );
    const user = userEvent.setup();
    renderApp(open());

    await user.type(await screen.findByTestId('project-title-input'), '!');
    await user.click(screen.getByTestId('project-save'));

    expect(await screen.findByTestId('project-title-input-error')).toHaveTextContent(
      'At most 120 characters.',
    );
    expect(screen.getByTestId('project-tabs-vi')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('save-status')).toHaveAttribute('data-state', 'dirty');
  });

  it('says which slug is taken and who holds it, in the trash or not', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(
      http.put(`${BASE}/projects/:id`, () =>
        HttpResponse.json(
          {
            type: 'x',
            title: 'x',
            status: 409,
            code: 'slug_taken',
            traceId: 't',
            conflict: { kind: 'project', id: uuid(150), title: 'Old one', location: 'trash' },
          },
          { status: 409, headers: { 'content-type': 'application/problem+json' } },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp(open());

    await user.type(await screen.findByTestId('project-title-input'), '!');
    await user.click(screen.getByTestId('project-save'));

    expect(await screen.findByTestId('project-slug-taken')).toHaveTextContent(
      'The slug “project-1” is held by the project “Old one” in the trash.',
    );
  });

  it('keeps the text and says the content is too large (413)', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(http.put(`${BASE}/projects/:id`, () => problem(413, 'request_too_large')));
    const user = userEvent.setup();
    renderApp(open());

    await user.type(await screen.findByTestId('project-title-input'), '!');
    await user.click(screen.getByTestId('project-save'));

    expect(await screen.findByTestId('editor-banner')).toHaveTextContent(
      'The content is too large',
    );
    expect(screen.getByTestId('project-title-input')).toHaveValue('Project 1!');
  });

  it('keeps the text and offers Try again on a server error', async () => {
    const state = fakeContent({ projects: [project(1)] });
    server.use(
      http.put(`${BASE}/projects/:id`, () => problem(500, 'internal_error'), { once: true }),
    );
    const user = userEvent.setup();
    renderApp(open());

    await user.type(await screen.findByTestId('project-title-input'), '!');
    await user.click(screen.getByTestId('project-save'));
    await user.click(await screen.findByTestId('save-retry'));

    await waitFor(() => expect(state.projects[0]!.title.en).toBe('Project 1!'));
  });

  it('goes back to the list with a notice when the project is in the trash now', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(
      http.put(`${BASE}/projects/:id`, () =>
        HttpResponse.json(
          { type: 'x', title: 'x', status: 409, code: 'project_deleted', traceId: 't' },
          { status: 409, headers: { 'content-type': 'application/problem+json' } },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp(open());

    await user.type(await screen.findByTestId('project-title-input'), '!');
    await user.click(screen.getByTestId('project-save'));

    expect(await screen.findByTestId('projects-page')).toBeInTheDocument();
    expect(
      screen.getByText('The project is in the trash, so it cannot be changed.'),
    ).toBeInTheDocument();
  });

  it('opens a project that is in the trash as read only with a notice', async () => {
    fakeContent({ projects: [project(1, { deletedAt: '2026-12-10T09:00:00Z' })] });
    renderApp(open());

    expect(await screen.findByTestId('editor-in-trash')).toBeInTheDocument();
    expect(screen.getByTestId('project-save')).toBeDisabled();
    expect(screen.getByTestId('project-title-input')).toBeDisabled();
    expect(screen.queryByTestId('project-publish')).not.toBeInTheDocument();
  });

  it('says the project is gone for a 404 and for an id that is not there', async () => {
    fakeContent();
    renderApp(open(9));

    expect(await screen.findByTestId('editor-failed')).toHaveTextContent(
      'This project no longer exists.',
    );
    expect(screen.queryByTestId('editor-retry')).not.toBeInTheDocument();
  });

  it('offers Try again when the project cannot be loaded', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(
      http.get(`${BASE}/projects/:id`, () => problem(503, 'internal_error'), { once: true }),
    );
    const user = userEvent.setup();
    renderApp(open());

    await user.click(await screen.findByTestId('editor-retry'));

    expect(await screen.findByTestId('project-title-input')).toHaveValue('Project 1');
  });

  it('moves to the trash from the editor after a question', async () => {
    const state = fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());

    await user.click(await screen.findByTestId('project-trash'));
    await user.click(screen.getByTestId('trash-dialog-confirm'));

    await waitFor(() => expect(state.calls).toContain(`trash-project ${uuid(101)}`));
    expect(await screen.findByTestId('projects-page')).toBeInTheDocument();
  });
});

describe('the cover', () => {
  it('picks an image from the library and saves it with the project', async () => {
    const state = fakeContent({ projects: [project(1)] });
    server.use(
      http.get(`${BASE}/media`, () =>
        HttpResponse.json({
          items: [
            {
              id: uuid(900),
              fileName: 'cover.png',
              publicPath: `/api/public/media/${uuid(900)}.webp`,
              contentType: 'image/webp',
              sizeBytes: 1,
              width: 1,
              height: 1,
              altVi: '',
              altEn: 'A cover',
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
    renderApp(open());

    await user.click(await screen.findByTestId('project-cover-choose'));
    await user.click(await screen.findByTestId('picker-item'));
    expect(screen.getByTestId('project-cover-image')).toHaveAttribute(
      'src',
      expect.stringContaining(`/api/public/media/${uuid(900)}.webp`),
    );
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.projects[0]!.coverMediaId).toBe(uuid(900)));
    await user.click(await screen.findByTestId('project-cover-remove'));
    expect(screen.getByTestId('project-cover-none')).toBeInTheDocument();
  });

  it('drops a cover that is no longer in the library and tells the owner', async () => {
    fakeContent({ projects: [project(1, { coverMediaId: uuid(901) })] });
    server.use(
      http.put(`${BASE}/projects/:id`, () =>
        HttpResponse.json(
          { type: 'x', title: 'x', status: 404, code: 'not_found', traceId: 't', target: 'media' },
          { status: 404, headers: { 'content-type': 'application/problem+json' } },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp(open());

    await user.type(await screen.findByTestId('project-title-input'), '!');
    await user.click(screen.getByTestId('project-save'));

    expect(await screen.findByTestId('editor-banner')).toHaveTextContent(
      'no longer in the library',
    );
    expect(screen.getByTestId('project-cover-none')).toBeInTheDocument();
  });
});

describe('publishing from the editor', () => {
  it('publishes one language that is ready and says the other is missing', async () => {
    const state = fakeContent({ projects: [project(1, { summary: loc('Summary', '') })] });
    const user = userEvent.setup();
    renderApp(open());

    await user.click(await screen.findByTestId('project-publish'));
    const dialog = screen.getByRole('dialog', { name: 'Publish' });
    expect(within(dialog).getByTestId('publish-status-vi')).toHaveTextContent('Missing: Summary');
    await user.click(within(dialog).getByTestId('publish-confirm'));

    expect(
      await screen.findByText('Published. The other language has no published version.'),
    ).toBeInTheDocument();
    expect(state.bodies.at(-1)).toEqual({ languages: ['en'] });
    expect(screen.getByTestId('editor-state-en')).toHaveTextContent('Published since 13/12/2026');
    expect(screen.getByTestId('editor-state-vi')).toHaveTextContent('Draft');
    // Once published, the slug is locked (BR1.4).
    expect(screen.getByTestId('project-slug-input')).toBeDisabled();
  });

  it('cannot publish while there are unsaved changes, and says so', async () => {
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());

    await user.type(await screen.findByTestId('project-title-input'), '!');

    expect(screen.getByTestId('project-publish')).toBeDisabled();
    expect(screen.getByTestId('project-publish-hint')).toHaveTextContent(
      'Save your changes before you publish',
    );
  });

  it('unpublishes a language and keeps the slug locked', async () => {
    const state = fakeContent({ projects: [project(1, { publication: published() })] });
    const user = userEvent.setup();
    renderApp(open());

    await user.click(await screen.findByTestId('project-unpublish'));
    await user.click(within(screen.getByTestId('publish-dialog')).getByTestId('publish-lang-vi'));
    await user.click(screen.getByTestId('publish-confirm'));

    await waitFor(() => expect(screen.getByTestId('editor-state-en')).toHaveTextContent('Draft'));
    expect(state.bodies.at(-1)).toEqual({ languages: ['en'] });
    expect(screen.getByTestId('editor-state-vi')).toHaveTextContent('Published since');
    expect(screen.getByTestId('project-slug-input')).toBeDisabled();
  });

  it('keeps the dialog and lists what is missing when the server refuses (422)', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(
      http.post(`${BASE}/projects/:id/publish`, () =>
        invalidBody([{ field: 'summary', code: 'missing_field', lang: 'en' }]),
      ),
    );
    const user = userEvent.setup();
    renderApp(open());

    await user.click(await screen.findByTestId('project-publish'));
    await user.click(screen.getByTestId('publish-confirm'));

    expect(await screen.findByTestId('publish-error')).toHaveTextContent('Summary: Required.');
    expect(screen.getByTestId('publish-dialog')).toBeInTheDocument();
  });
});

describe('a version conflict (BR9.3)', () => {
  function elsewhere(state: ReturnType<typeof fakeContent>) {
    const stored = state.projects[0]!;
    stored.title = loc('Changed elsewhere', 'Đã đổi nơi khác');
    stored.version = 5;
  }

  it('keeps the text, shows it beside the stored one and loads the stored one after a second click', async () => {
    const state = fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());
    await user.type(await screen.findByTestId('project-title-input'), ' mine');
    elsewhere(state);

    await user.click(screen.getByTestId('project-save'));

    const dialog = await screen.findByRole('alertdialog', {
      name: 'The content was changed elsewhere',
    });
    expect(within(dialog).getAllByTestId('conflict-mine')[0]).toHaveTextContent('Project 1 mine');
    expect(within(dialog).getAllByTestId('conflict-theirs')[0]).toHaveTextContent(
      'Changed elsewhere',
    );
    expect(state.projects[0]!.title.en).toBe('Changed elsewhere');

    await user.click(within(dialog).getByTestId('conflict-load'));
    expect(within(dialog).getByTestId('conflict-confirm')).toHaveTextContent(
      'drops the text you are writing',
    );
    await user.click(within(dialog).getByTestId('conflict-load-confirm'));

    await waitFor(() => expect(screen.queryByTestId('conflict-dialog')).not.toBeInTheDocument());
    expect(screen.getByTestId('project-title-input')).toHaveValue('Changed elsewhere');
    expect(screen.getByTestId('save-status')).toHaveAttribute('data-state', 'clean');

    // The next save carries the new version.
    await user.type(screen.getByTestId('project-title-input'), '!');
    await user.click(screen.getByTestId('project-save'));
    await waitFor(() => expect(state.projects[0]!.version).toBe(6));
    expect(state.match.at(-1)).toBe('5');
  });

  it('keeps the text when the dialog is closed, and offers to copy it', async () => {
    const state = fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());
    await user.type(await screen.findByTestId('project-title-input'), ' mine');
    elsewhere(state);
    await user.click(screen.getByTestId('project-save'));

    await user.click(await screen.findByTestId('conflict-copy'));
    expect(await screen.findByTestId('conflict-copy-status')).toHaveTextContent(
      'Your text was copied.',
    );
    expect(await navigator.clipboard.readText()).toContain('Project 1 mine');

    await user.click(screen.getByTestId('conflict-close'));
    expect(screen.queryByTestId('conflict-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('project-title-input')).toHaveValue('Project 1 mine');
    expect(screen.getByTestId('save-status')).toHaveAttribute('data-state', 'dirty');
  });

  it('reads the project again when the answer does not carry the stored one', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(http.put(`${BASE}/projects/:id`, () => conflictBody(null), { once: true }));
    const user = userEvent.setup();
    renderApp(open());
    await user.type(await screen.findByTestId('project-title-input'), '!');

    await user.click(screen.getByTestId('project-save'));
    await user.click(await screen.findByTestId('conflict-load'));
    await user.click(screen.getByTestId('conflict-load-confirm'));

    await waitFor(() => expect(screen.getByTestId('project-title-input')).toHaveValue('Project 1'));
  });
});
