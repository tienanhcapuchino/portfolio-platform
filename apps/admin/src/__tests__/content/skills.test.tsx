import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { renderApp } from '../support/render';
import { problem, server } from '../support/server';
import { BASE, fakeContent, invalidBody, loc, skill, uuid } from './fakeContent';

const rows = () => screen.getAllByTestId('skill-row');

describe('the skills (BR7)', () => {
  it('lists 20 to a page with the total and pages with the keyboard-usable buttons', async () => {
    const state = fakeContent({
      skills: Array.from({ length: 45 }, (_, index) => skill(index + 1)),
    });
    const user = userEvent.setup();
    renderApp('/skills');

    await waitFor(() => expect(rows()).toHaveLength(20));
    expect(screen.getByTestId('skills-pager-status')).toHaveTextContent('Page 1 of 3 · 45 items');
    expect(within(rows()[0]!).getByTestId('skill-name')).toHaveTextContent('Skill 1');
    expect(within(rows()[0]!).getByTestId('skill-group')).toHaveTextContent('Backend');

    await user.click(screen.getByTestId('skills-pager-next'));
    await waitFor(() => expect(state.calls).toContain('list-skills 2'));
    await waitFor(() =>
      expect(within(rows()[0]!).getByTestId('skill-name')).toHaveTextContent('Skill 21'),
    );
  });

  it('shows the empty state and Try again when the list does not load', async () => {
    fakeContent({ skills: [] });
    server.use(http.get(`${BASE}/skills`, () => problem(503, 'internal_error'), { once: true }));
    const user = userEvent.setup();
    renderApp('/skills');

    await user.click(await screen.findByTestId('skills-retry'));

    expect(await screen.findByTestId('skills-empty')).toBeInTheDocument();
  });

  it('creates a skill with a name and a group in both languages', async () => {
    const state = fakeContent({ skills: [] });
    const user = userEvent.setup();
    renderApp('/skills');

    await user.click(await screen.findByTestId('skill-new'));
    await user.type(screen.getByTestId('skill-name-input'), 'PostgreSQL');
    await user.type(screen.getByTestId('skill-group-input'), 'Data');
    await user.click(screen.getByTestId('skill-tabs-vi'));
    await user.type(screen.getByTestId('skill-name-input'), 'PostgreSQL');
    await user.type(screen.getByTestId('skill-group-input'), 'Dữ liệu');
    await user.click(screen.getByTestId('skill-save'));

    await waitFor(() => expect(state.calls).toContain('create-skill'));
    expect(state.bodies.at(-1)).toEqual({
      name: { en: 'PostgreSQL', vi: 'PostgreSQL' },
      group: { en: 'Data', vi: 'Dữ liệu' },
    });
    expect(await screen.findAllByTestId('skill-row')).toHaveLength(1);
  });

  it.each([
    [29, 'Page 2 of 2 · 30 items', 10],
    [20, 'Page 2 of 2 · 21 items', 1],
  ])(
    'goes to the page of a new skill, which is added at the end (%i skills before)',
    async (before, status, onPage) => {
      fakeContent({ skills: Array.from({ length: before }, (_, index) => skill(index + 1)) });
      const user = userEvent.setup();
      renderApp('/skills');
      await waitFor(() => expect(rows()).toHaveLength(20));

      await user.click(screen.getByTestId('skill-new'));
      await user.type(screen.getByTestId('skill-name-input'), 'Newest');
      await user.type(screen.getByTestId('skill-group-input'), 'Data');
      await user.click(screen.getByTestId('skill-save'));

      await waitFor(() => expect(rows()).toHaveLength(onPage));
      expect(within(rows().at(-1)!).getByTestId('skill-name')).toHaveTextContent('Newest');
      expect(screen.getByTestId('skills-pager-status')).toHaveTextContent(status);
    },
  );

  it('says a name over 80 characters is too long, under the language it is in', async () => {
    fakeContent({ skills: [] });
    const user = userEvent.setup();
    renderApp('/skills');

    await user.click(await screen.findByTestId('skill-new'));
    fireEvent.change(screen.getByTestId('skill-name-input'), { target: { value: 'x'.repeat(81) } });
    expect(screen.getByTestId('skill-name-input-count')).toHaveTextContent('81 / 80 characters');
    await user.click(screen.getByTestId('skill-save'));

    expect(await screen.findByTestId('skill-name-input-error')).toHaveTextContent(
      'At most 80 characters.',
    );
    expect(screen.getByTestId('skill-dialog')).toBeInTheDocument();
  });

  it('edits a skill with the version it read', async () => {
    const state = fakeContent({ skills: [skill(1)] });
    const user = userEvent.setup();
    renderApp('/skills');
    await waitFor(() => expect(rows()).toHaveLength(1));

    await user.click(within(rows()[0]!).getByTestId('skill-edit'));
    await user.type(screen.getByTestId('skill-name-input'), '!');
    await user.click(screen.getByTestId('skill-save'));

    await waitFor(() => expect(state.calls).toContain(`update-skill ${uuid(401)}`));
    expect(state.match.at(-1)).toBe('1');
    await waitFor(() =>
      expect(within(rows()[0]!).getByTestId('skill-name')).toHaveTextContent('Skill 1!'),
    );
  });

  it('shows a conflict and loads the stored skill', async () => {
    const state = fakeContent({ skills: [skill(1)] });
    const user = userEvent.setup();
    renderApp('/skills');
    await waitFor(() => expect(rows()).toHaveLength(1));
    await user.click(within(rows()[0]!).getByTestId('skill-edit'));
    await user.type(screen.getByTestId('skill-name-input'), ' mine');
    state.skills[0] = skill(1, { name: loc('Elsewhere', 'Nơi khác'), version: 3 });

    await user.click(screen.getByTestId('skill-save'));
    const alert = await screen.findByRole('alertdialog', {
      name: 'The content was changed elsewhere',
    });
    await user.click(within(alert).getByTestId('conflict-load'));
    await user.click(within(alert).getByTestId('conflict-load-confirm'));

    expect(screen.getByTestId('skill-name-input')).toHaveValue('Elsewhere');
  });

  it('closes the dialog with Escape after asking when there is unsaved text, and gives the focus back', async () => {
    fakeContent({ skills: [skill(1)] });
    const user = userEvent.setup();
    renderApp('/skills');
    await waitFor(() => expect(rows()).toHaveLength(1));
    const opener = within(rows()[0]!).getByTestId('skill-edit');

    await user.click(opener);
    await user.type(screen.getByTestId('skill-name-input'), '!');
    fireEvent.keyDown(screen.getByTestId('skill-dialog'), { key: 'Escape' });
    await user.click(await screen.findByTestId('skill-discard-confirm'));

    expect(screen.queryByTestId('skill-dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('deletes after a question that says it cannot be undone, and goes back a page when the page is empty', async () => {
    const state = fakeContent({
      skills: Array.from({ length: 21 }, (_, index) => skill(index + 1)),
    });
    const user = userEvent.setup();
    renderApp('/skills?page=2');
    await waitFor(() => expect(rows()).toHaveLength(1));

    await user.click(within(rows()[0]!).getByTestId('skill-delete'));
    expect(screen.getByTestId('skill-delete-dialog-warning')).toHaveTextContent(
      'This cannot be undone.',
    );
    await user.click(screen.getByTestId('skill-delete-dialog-confirm'));

    await waitFor(() => expect(state.calls).toContain(`delete-skill ${uuid(421)}`));
    await waitFor(() => expect(rows()).toHaveLength(20));
    expect(screen.getByTestId('skills-pager-status')).toHaveTextContent('Page 1 of 1 · 20 items');
  });

  it('reloads the list when the skill was changed elsewhere before the delete', async () => {
    const state = fakeContent({ skills: [skill(1)] });
    const user = userEvent.setup();
    renderApp('/skills');
    await waitFor(() => expect(rows()).toHaveLength(1));
    state.skills[0]!.version = 9;

    await user.click(within(rows()[0]!).getByTestId('skill-delete'));
    await user.click(screen.getByTestId('skill-delete-dialog-confirm'));

    expect(
      await screen.findByText('The content was changed elsewhere. The list was reloaded.'),
    ).toBeInTheDocument();
    expect(state.skills).toHaveLength(1);
  });

  it('keeps the dialog and says it failed when the server errors on delete', async () => {
    fakeContent({ skills: [skill(1)] });
    server.use(http.delete(`${BASE}/skills/:id`, () => invalidBody([], 500)));
    const user = userEvent.setup();
    renderApp('/skills');
    await waitFor(() => expect(rows()).toHaveLength(1));

    await user.click(within(rows()[0]!).getByTestId('skill-delete'));
    await user.click(screen.getByTestId('skill-delete-dialog-confirm'));

    expect(await screen.findByTestId('skill-delete-dialog-error')).toHaveTextContent(
      'Something went wrong.',
    );
  });
});
