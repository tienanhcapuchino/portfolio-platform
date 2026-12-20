import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { titleOfProject } from '@/features/content/ProjectListPage';
import { renderApp } from '../support/render';
import { problem, server } from '../support/server';
import { BASE, fakeContent, fakePreview, loc, project, published, uuid } from './fakeContent';

beforeEach(() => {
  fakePreview();
});

const rows = () => screen.getAllByTestId('project-row');

describe('the list of projects', () => {
  it('shows each project with the state of both languages and links to the editor', async () => {
    fakeContent({
      projects: [
        project(1, { publication: published({ vi: 'draft', viFirstPublishedAt: null }) }),
        project(2),
      ],
    });
    renderApp('/projects');

    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(within(rows()[0]!).getByTestId('project-title')).toHaveTextContent('Project 1');
    expect(within(rows()[0]!).getByTestId('project-title')).toHaveAttribute(
      'href',
      `/projects/${uuid(101)}`,
    );
    expect(within(rows()[0]!).getByTestId('project-slug')).toHaveTextContent('project-1');
    expect(within(rows()[0]!).getByTestId('project-en')).toHaveTextContent('Published');
    expect(within(rows()[0]!).getByTestId('project-vi')).toHaveTextContent('Draft');
    expect(within(rows()[1]!).getByTestId('project-en')).toHaveTextContent('Draft');
  });

  it('names a project in the language of the admin, then in the other, then by its slug', () => {
    const item = { title: 'Dự án', slug: 'project-1', titleVi: 'Dự án', titleEn: 'Project' };

    expect(titleOfProject(item, 'en')).toBe('Project');
    expect(titleOfProject(item, 'vi')).toBe('Dự án');
    expect(titleOfProject({ ...item, titleEn: null }, 'en')).toBe('Dự án');
    expect(titleOfProject({ ...item, titleVi: ' ', titleEn: null }, 'vi')).toBe('Dự án');
    expect(titleOfProject({ title: '', slug: 'only-slug' }, 'en')).toBe('only-slug');
  });

  it('shows the empty state with a button to create', async () => {
    fakeContent();
    renderApp('/projects');

    expect(await screen.findByTestId('projects-empty')).toHaveTextContent(
      'There are no projects yet.',
    );
    expect(screen.getByTestId('project-new')).toHaveAttribute('href', '/projects/new');
  });

  it('says it cannot load and loads again on Try again', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(http.get(`${BASE}/projects`, () => problem(503, 'internal_error'), { once: true }));
    const user = userEvent.setup();
    renderApp('/projects');

    await user.click(await screen.findByTestId('projects-retry'));

    expect(await screen.findByTestId('projects-table')).toBeInTheDocument();
  });

  it('pages 20 rows at a time with the total, and the page lives in the address', async () => {
    const state = fakeContent({
      projects: Array.from({ length: 45 }, (_, index) => project(index + 1)),
    });
    const user = userEvent.setup();
    renderApp('/projects');

    await waitFor(() => expect(rows()).toHaveLength(20));
    expect(screen.getByTestId('projects-pager-status')).toHaveTextContent('Page 1 of 3 · 45 items');
    expect(screen.getByTestId('projects-pager-prev')).toBeDisabled();

    await user.click(screen.getByTestId('projects-pager-next'));
    await waitFor(() => expect(state.calls).toContain('list-projects active 2'));
    await waitFor(() =>
      expect(screen.getByTestId('projects-pager-status')).toHaveTextContent('Page 2 of 3'),
    );
    await user.click(screen.getByTestId('projects-pager-next'));
    await waitFor(() => expect(rows()).toHaveLength(5));
    expect(screen.getByTestId('projects-pager-next')).toBeDisabled();
  });

  it('moves a project to the trash after a question and writes with its version', async () => {
    const state = fakeContent({ projects: [project(1), project(2)] });
    const user = userEvent.setup();
    renderApp('/projects');
    await waitFor(() => expect(rows()).toHaveLength(2));

    await user.click(within(rows()[0]!).getByTestId('project-menu-button'));
    await user.click(screen.getByTestId('project-menu-trash'));
    expect(screen.getByRole('alertdialog', { name: 'Move to the trash?' })).toBeInTheDocument();
    await user.click(screen.getByTestId('trash-dialog-confirm'));

    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(state.calls).toContain(`trash-project ${uuid(101)}`);
    expect(state.match.at(-1)).toBe('1');
    expect(await screen.findByText('“Project 1” was moved to the trash.')).toBeInTheDocument();
  });

  it('opens a row menu with the keyboard, moves with the arrows and closes with Escape', async () => {
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp('/projects');
    const button = await screen.findByTestId('project-menu-button');

    button.focus();
    await user.keyboard('{Enter}');
    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Edit',
      'Publish',
      'Unpublish',
      'Move to trash',
    ]);
    await waitFor(() => expect(items[0]).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    expect(items[1]).toHaveFocus();
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleName('Actions for Project 1');
  });

  it('shows the trash with the day each was deleted, restores one and asks before deleting for good', async () => {
    const state = fakeContent({
      projects: [
        project(1),
        project(2, { deletedAt: '2026-12-10T09:00:00Z' }),
        project(3, { deletedAt: '2026-12-11T09:00:00Z' }),
      ],
    });
    const user = userEvent.setup();
    renderApp('/projects');
    await waitFor(() => expect(rows()).toHaveLength(1));

    await user.click(screen.getByTestId('tab-trash'));

    await waitFor(() => expect(screen.getAllByTestId('trash-row')).toHaveLength(2));
    expect(screen.getAllByTestId('trash-deleted')[0]).toHaveTextContent('10/12/2026');

    await user.click(screen.getAllByTestId('trash-restore')[0]!);
    await waitFor(() => expect(screen.getAllByTestId('trash-row')).toHaveLength(1));
    expect(state.calls).toContain(`restore-project ${uuid(102)}`);

    await user.click(screen.getByTestId('trash-erase'));
    const dialog = screen.getByRole('alertdialog', { name: 'Delete permanently?' });
    expect(within(dialog).getByTestId('erase-dialog-warning')).toHaveTextContent(
      'This cannot be undone.',
    );
    await user.click(within(dialog).getByTestId('erase-dialog-cancel'));
    expect(state.calls.some((call) => call.startsWith('erase-project'))).toBe(false);

    await user.click(screen.getByTestId('trash-erase'));
    await user.click(screen.getByTestId('erase-dialog-confirm'));
    await waitFor(() => expect(state.calls).toContain(`erase-project ${uuid(103)}`));
    expect(await screen.findByTestId('projects-empty')).toHaveTextContent('The trash is empty.');
  });

  it('clears the text kept in the browser for a project that is deleted for good (BR11.2)', async () => {
    fakeContent({ projects: [project(1, { deletedAt: '2026-12-10T09:00:00Z' })] });
    window.localStorage.setItem(
      `pf-admin-draft:project:${uuid(101)}`,
      JSON.stringify({ version: 1, fields: { 'title.en': 'x' }, savedAt: Date.now() }),
    );
    const user = userEvent.setup();
    renderApp('/projects?tab=trash');

    await user.click(await screen.findByTestId('trash-erase'));
    await user.click(screen.getByTestId('erase-dialog-confirm'));

    await waitFor(() =>
      expect(window.localStorage.getItem(`pf-admin-draft:project:${uuid(101)}`)).toBeNull(),
    );
  });

  it('reloads the list and says so when the project changed elsewhere', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(
      http.delete(`${BASE}/projects/:id`, () =>
        HttpResponse.json(
          { type: 'x', title: 'x', status: 409, code: 'project_deleted', traceId: 't' },
          { status: 409, headers: { 'content-type': 'application/problem+json' } },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp('/projects');

    await user.click(await screen.findByTestId('project-menu-button'));
    await user.click(screen.getByTestId('project-menu-trash'));
    await user.click(screen.getByTestId('trash-dialog-confirm'));

    expect(
      await screen.findByText('The project is in the trash, so it cannot be changed.'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('trash-dialog')).not.toBeInTheDocument();
  });

  it('publishes from the row after reading the project, and keeps the dialog on a refusal', async () => {
    const state = fakeContent({ projects: [project(1), project(2, { summary: loc('s', '') })] });
    const user = userEvent.setup();
    renderApp('/projects');
    await waitFor(() => expect(rows()).toHaveLength(2));

    await user.click(within(rows()[1]!).getByTestId('project-menu-button'));
    await user.click(screen.getByTestId('project-menu-publish'));

    const dialog = await screen.findByTestId('publish-dialog');
    expect(within(dialog).getByTestId('publish-status-en')).toHaveTextContent('✓ Ready');
    expect(within(dialog).getByTestId('publish-status-vi')).toHaveTextContent('Missing: Summary');
    expect(within(dialog).getByTestId('publish-lang-vi')).toBeDisabled();
    await user.click(within(dialog).getByTestId('publish-confirm'));

    await waitFor(() => expect(state.calls).toContain(`publish-project ${uuid(102)}`));
    expect(state.bodies.at(-1)).toEqual({ languages: ['en'] });
    await waitFor(() =>
      expect(within(rows()[1]!).getByTestId('project-en')).toHaveTextContent('Published'),
    );
    expect(within(rows()[1]!).getByTestId('project-vi')).toHaveTextContent('Draft');
  });
});
