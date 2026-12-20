import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { moved } from '@/features/content/ExperienceListPage';
import { renderApp } from '../support/render';
import { server } from '../support/server';
import { BASE, experience, fakeContent, invalidBody, loc, uuid } from './fakeContent';

const rows = () => screen.getAllByTestId('experience-row');
const titles = () => rows().map((row) => within(row).getByTestId('experience-title').textContent);

describe('the experiences (BR6)', () => {
  it('lists the entries in order with kind and period, and "Present" for an open end', async () => {
    fakeContent({
      experiences: [
        experience(1),
        experience(2, { kind: 'Education', startMonth: '2014-09', endMonth: '2018-06' }),
      ],
    });
    renderApp('/experiences');

    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(titles()).toEqual(['Company 1', 'Company 2']);
    expect(within(rows()[0]!).getByTestId('experience-period')).toHaveTextContent(
      '01/2020 – Present',
    );
    expect(within(rows()[1]!).getByTestId('experience-period')).toHaveTextContent(
      '09/2014 – 06/2018',
    );
    expect(within(rows()[1]!).getByTestId('experience-role-text')).toHaveTextContent(
      'Engineer 2 · Education',
    );
  });

  it('labels the kind the api sends in lower case (it sends "education", not "Education")', async () => {
    fakeContent({
      experiences: [experience(1, { kind: 'education' }), experience(2, { kind: 'work' })],
    });
    renderApp('/experiences');

    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(within(rows()[0]!).getByTestId('experience-role-text')).toHaveTextContent(
      'Engineer 1 · Education',
    );
    expect(within(rows()[1]!).getByTestId('experience-role-text')).toHaveTextContent(
      'Engineer 2 · Work',
    );
  });

  it('shows the empty state, and Try again when the list does not load', async () => {
    fakeContent({ experiences: [] });
    server.use(
      http.get(`${BASE}/experiences`, () => new Response(null, { status: 503 }), { once: true }),
    );
    const user = userEvent.setup();
    renderApp('/experiences');

    await user.click(await screen.findByTestId('experiences-retry'));

    expect(await screen.findByTestId('experiences-empty')).toBeInTheDocument();
  });

  it('moves an entry down with the button: one call with every id and version in the new order', async () => {
    const state = fakeContent({ experiences: [experience(1), experience(2), experience(3)] });
    const user = userEvent.setup();
    renderApp('/experiences');
    await waitFor(() => expect(rows()).toHaveLength(3));

    await user.click(within(rows()[0]!).getByTestId('experience-down'));

    await waitFor(() => expect(state.calls).toContain('reorder-experiences'));
    expect(state.bodies.at(-1)).toEqual({
      items: [
        { id: uuid(302), version: 1 },
        { id: uuid(301), version: 1 },
        { id: uuid(303), version: 1 },
      ],
    });
    expect(titles()).toEqual(['Company 2', 'Company 1', 'Company 3']);
    expect(screen.getByTestId('experience-announce')).toHaveTextContent(
      'Company 1 moved to position 2 of 3.',
    );
  });

  it('moves an entry up with the button, and the ends cannot move past the list', async () => {
    const state = fakeContent({ experiences: [experience(1), experience(2)] });
    const user = userEvent.setup();
    renderApp('/experiences');
    await waitFor(() => expect(rows()).toHaveLength(2));

    expect(within(rows()[0]!).getByTestId('experience-up')).toBeDisabled();
    expect(within(rows()[1]!).getByTestId('experience-down')).toBeDisabled();
    await user.click(within(rows()[1]!).getByTestId('experience-up'));

    await waitFor(() => expect(state.experiences.map((e) => e.id)).toEqual([uuid(302), uuid(301)]));
  });

  it('gives the same result by dragging an entry onto another', async () => {
    const state = fakeContent({ experiences: [experience(1), experience(2), experience(3)] });
    renderApp('/experiences');
    await waitFor(() => expect(rows()).toHaveLength(3));

    fireEvent.dragStart(rows()[2]!);
    fireEvent.dragOver(rows()[0]!);
    fireEvent.drop(rows()[0]!);

    await waitFor(() =>
      expect(state.experiences.map((e) => e.id)).toEqual([uuid(303), uuid(301), uuid(302)]),
    );
  });

  it('reloads the list and says so when the order was refused because the list changed elsewhere', async () => {
    const state = fakeContent({ experiences: [experience(1), experience(2)] });
    const user = userEvent.setup();
    renderApp('/experiences');
    await waitFor(() => expect(rows()).toHaveLength(2));
    state.experiences[1]!.version = 7;

    await user.click(within(rows()[0]!).getByTestId('experience-down'));

    expect(
      await screen.findByText(/The list was changed elsewhere, so the order was not changed/),
    ).toBeInTheDocument();
    await waitFor(() => expect(titles()).toEqual(['Company 1', 'Company 2']));
  });

  it('lists a kind it does not know as it is, so the dialog shows what is saved and saving keeps it', async () => {
    const state = fakeContent({ experiences: [{ ...experience(1), kind: 'volunteer' }] });
    const user = userEvent.setup();
    renderApp('/experiences');

    await user.click(
      within((await screen.findAllByTestId('experience-row'))[0]!).getByTestId('experience-edit'),
    );
    const dialog = screen.getByRole('dialog');

    expect(within(dialog).getByTestId('experience-kind')).toHaveValue('volunteer');
    await user.click(within(dialog).getByTestId('experience-save'));
    await waitFor(() => expect(state.bodies.at(-1)).toMatchObject({ kind: 'volunteer' }));
  });

  it('creates an entry in a dialog: kind, months, both languages and achievements', async () => {
    const state = fakeContent({ experiences: [] });
    const user = userEvent.setup();
    renderApp('/experiences');

    await user.click(await screen.findByTestId('experience-new'));
    const dialog = screen.getByRole('dialog', { name: 'Add experience or education' });
    await user.selectOptions(within(dialog).getByTestId('experience-kind'), 'Education');
    fireEvent.change(within(dialog).getByTestId('experience-start'), {
      target: { value: '2014-09' },
    });
    await user.type(within(dialog).getByTestId('experience-organization'), 'University');
    await user.type(within(dialog).getByTestId('experience-role'), 'Student');
    await user.click(within(dialog).getByTestId('experience-achievement-add'));
    await user.type(within(dialog).getByTestId('experience-achievement-0'), 'Top 5');
    await user.click(within(dialog).getByTestId('experience-tabs-vi'));
    await user.type(within(dialog).getByTestId('experience-organization'), 'Đại học');
    await user.type(within(dialog).getByTestId('experience-role'), 'Sinh viên');
    await user.type(within(dialog).getByTestId('experience-achievement-0'), 'Top 5 VN');
    await user.click(within(dialog).getByTestId('experience-save'));

    await waitFor(() => expect(state.calls).toContain('create-experience'));
    expect(state.bodies.at(-1)).toMatchObject({
      kind: 'Education',
      organization: { en: 'University', vi: 'Đại học' },
      role: { en: 'Student', vi: 'Sinh viên' },
      startMonth: '2014-09',
      endMonth: null,
      achievements: [{ en: 'Top 5', vi: 'Top 5 VN' }],
    });
    await waitFor(() => expect(screen.queryByTestId('experience-dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
  });

  it('sends the choice to hide the dates, and marks a hidden entry in the list', async () => {
    const state = fakeContent({ experiences: [experience(1, { hideDates: true })] });
    const user = userEvent.setup();
    renderApp('/experiences');

    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(within(rows()[0]!).getByTestId('experience-dates-hidden')).toHaveTextContent(
      'dates hidden on the site',
    );

    await user.click(within(rows()[0]!).getByTestId('experience-edit'));
    const dialog = screen.getByTestId('experience-dialog');
    const box = within(dialog).getByTestId('experience-hide-dates');
    expect(box).toBeChecked();
    await user.click(box);
    await user.click(within(dialog).getByTestId('experience-save'));

    await waitFor(() =>
      expect(state.calls.some((call) => call.startsWith('update-experience'))).toBe(true),
    );
    expect(state.bodies.at(-1)).toMatchObject({ hideDates: false });
  });

  it('does not send an end month before the start month', async () => {
    const state = fakeContent({ experiences: [] });
    const user = userEvent.setup();
    renderApp('/experiences');

    await user.click(await screen.findByTestId('experience-new'));
    fireEvent.change(screen.getByTestId('experience-start'), { target: { value: '2020-05' } });
    fireEvent.change(screen.getByTestId('experience-end'), { target: { value: '2019-01' } });

    expect(screen.getByTestId('experience-end-error')).toHaveTextContent(
      'The end month cannot be before the start month.',
    );
    expect(screen.getByTestId('experience-save')).toBeDisabled();
    expect(state.calls).not.toContain('create-experience');
  });

  it('shows the error of a field under the language it belongs to', async () => {
    fakeContent({ experiences: [] });
    server.use(
      http.post(`${BASE}/experiences`, () =>
        invalidBody([{ field: 'organization', code: 'missing_field', lang: 'vi' }]),
      ),
    );
    const user = userEvent.setup();
    renderApp('/experiences');

    await user.click(await screen.findByTestId('experience-new'));
    await user.type(screen.getByTestId('experience-organization'), 'X');
    await user.click(screen.getByTestId('experience-save'));

    expect(await screen.findByTestId('experience-organization-error')).toHaveTextContent(
      'Required.',
    );
    expect(screen.getByTestId('experience-tabs-vi')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('experience-dialog')).toBeInTheDocument();
  });

  it('edits an entry with the version it read', async () => {
    const state = fakeContent({ experiences: [experience(1)] });
    const user = userEvent.setup();
    renderApp('/experiences');
    await waitFor(() => expect(rows()).toHaveLength(1));

    await user.click(within(rows()[0]!).getByTestId('experience-edit'));
    await user.type(screen.getByTestId('experience-organization'), ' Ltd');
    await user.click(screen.getByTestId('experience-save'));

    await waitFor(() => expect(state.calls).toContain(`update-experience ${uuid(301)}`));
    expect(state.match.at(-1)).toBe('1');
    await waitFor(() => expect(titles()).toEqual(['Company 1 Ltd']));
  });

  it('shows a conflict and loads the stored entry into the dialog', async () => {
    const state = fakeContent({ experiences: [experience(1)] });
    const user = userEvent.setup();
    renderApp('/experiences');
    await waitFor(() => expect(rows()).toHaveLength(1));
    await user.click(within(rows()[0]!).getByTestId('experience-edit'));
    await user.type(screen.getByTestId('experience-organization'), ' mine');
    state.experiences[0] = experience(1, {
      organization: loc('Elsewhere', 'Nơi khác'),
      version: 6,
    });

    await user.click(screen.getByTestId('experience-save'));
    const alert = await screen.findByRole('alertdialog', {
      name: 'The content was changed elsewhere',
    });
    await user.click(within(alert).getByTestId('conflict-load'));
    await user.click(within(alert).getByTestId('conflict-load-confirm'));

    expect(screen.getByTestId('experience-organization')).toHaveValue('Elsewhere');
  });

  it('asks before it drops text that is not saved when the dialog is closed with Escape', async () => {
    fakeContent({ experiences: [] });
    const user = userEvent.setup();
    renderApp('/experiences');
    const opener = await screen.findByTestId('experience-new');

    await user.click(opener);
    await user.type(screen.getByTestId('experience-organization'), 'X');
    fireEvent.keyDown(screen.getByTestId('experience-dialog'), { key: 'Escape' });
    expect(await screen.findByTestId('experience-discard')).toHaveTextContent(
      'There is text that is not saved.',
    );
    await user.click(screen.getByTestId('experience-keep'));
    expect(screen.queryByTestId('experience-discard')).not.toBeInTheDocument();

    fireEvent.keyDown(screen.getByTestId('experience-dialog'), { key: 'Escape' });
    await user.click(await screen.findByTestId('experience-discard-confirm'));
    expect(screen.queryByTestId('experience-dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('closes at once with Escape when there is nothing to lose', async () => {
    fakeContent({ experiences: [] });
    const user = userEvent.setup();
    renderApp('/experiences');

    await user.click(await screen.findByTestId('experience-new'));
    fireEvent.keyDown(screen.getByTestId('experience-dialog'), { key: 'Escape' });

    expect(screen.queryByTestId('experience-dialog')).not.toBeInTheDocument();
  });

  it('deletes an entry only after a question that says it cannot be undone, and drops its kept text', async () => {
    const state = fakeContent({ experiences: [experience(1), experience(2)] });
    window.localStorage.setItem(
      `pf-admin-draft:experience:${uuid(301)}`,
      JSON.stringify({ version: 1, fields: { 'organization.en': 'x' }, savedAt: Date.now() }),
    );
    const user = userEvent.setup();
    renderApp('/experiences');
    await waitFor(() => expect(rows()).toHaveLength(2));

    await user.click(within(rows()[0]!).getByTestId('experience-delete'));
    const dialog = screen.getByRole('alertdialog', { name: 'Delete permanently?' });
    expect(within(dialog).getByTestId('experience-delete-dialog-warning')).toHaveTextContent(
      'This cannot be undone.',
    );
    await user.click(within(dialog).getByTestId('experience-delete-dialog-cancel'));
    expect(state.calls.some((call) => call.startsWith('delete-experience'))).toBe(false);

    await user.click(within(rows()[0]!).getByTestId('experience-delete'));
    await user.click(screen.getByTestId('experience-delete-dialog-confirm'));

    await waitFor(() => expect(titles()).toEqual(['Company 2']));
    expect(window.localStorage.getItem(`pf-admin-draft:experience:${uuid(301)}`)).toBeNull();
  });
});

describe('moving an item of a list', () => {
  it('puts it at the new place and keeps the others in order', () => {
    expect(moved(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moved(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  });
});
