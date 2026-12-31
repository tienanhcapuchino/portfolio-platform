import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../support/render';
import { fakeContent, experience, loc, profile } from './fakeContent';

const put = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

describe('the opening line and the hobbies of the profile (U15)', () => {
  it('shows the stored line in each language and saves a change with the rest of the profile', async () => {
    const state = fakeContent({
      profile: profile({ statement: loc('I build back ends.', 'Tôi xây back end.') }),
    });
    const user = userEvent.setup();
    renderApp('/profile');

    expect(await screen.findByTestId('profile-statement-input')).toHaveValue('I build back ends.');
    await user.click(screen.getByTestId('profile-tabs-vi'));
    expect(screen.getByTestId('profile-statement-input')).toHaveValue('Tôi xây back end.');

    put(screen.getByTestId('profile-statement-input'), 'Tôi xây back end cho phần cứng thật.');
    await user.click(screen.getByTestId('profile-save'));

    await waitFor(() => expect(state.calls).toContain('update-profile'));
    expect(state.bodies.at(-1)).toMatchObject({
      statement: { en: 'I build back ends.', vi: 'Tôi xây back end cho phần cứng thật.' },
    });
  });

  it('adds hobbies with an icon from the list, in order, at most six, and leaves out an empty one', async () => {
    const state = fakeContent();
    const user = userEvent.setup();
    renderApp('/profile');

    await screen.findByTestId('profile-hobbies');
    expect(screen.queryAllByTestId('profile-hobby-row')).toHaveLength(0);
    await user.click(screen.getByTestId('profile-hobby-add'));
    await user.click(screen.getByTestId('profile-hobby-add'));
    const rows = screen.getAllByTestId('profile-hobby-row');
    await user.selectOptions(within(rows[0]!).getByTestId('profile-hobby-icon'), 'bike');
    put(within(rows[0]!).getByTestId('profile-hobby-text'), 'Cycling');
    await user.click(screen.getByTestId('profile-save'));

    await waitFor(() => expect(state.calls).toContain('update-profile'));
    expect(state.bodies.at(-1)).toMatchObject({
      hobbies: [{ icon: 'bike', text: { en: 'Cycling', vi: null }, displayOrder: 0 }],
    });

    for (let i = 0; i < 6; i += 1) {
      const add = screen.queryByTestId('profile-hobby-add');
      if (add) await user.click(add);
    }
    expect(screen.getAllByTestId('profile-hobby-row')).toHaveLength(6);
    expect(screen.queryByTestId('profile-hobby-add')).toBeNull();
  });

  it('shows the stored hobbies and removes one', async () => {
    fakeContent({
      profile: profile({
        hobbies: [
          { icon: 'book', text: loc('Reading', 'Đọc sách'), displayOrder: 0 },
          { icon: 'music', text: loc('Music', 'Nhạc'), displayOrder: 1 },
        ],
      }),
    });
    const user = userEvent.setup();
    renderApp('/profile');

    const rows = await screen.findAllByTestId('profile-hobby-row');
    expect(within(rows[0]!).getByTestId('profile-hobby-icon')).toHaveValue('book');
    expect(within(rows[1]!).getByTestId('profile-hobby-text')).toHaveValue('Music');

    await user.click(within(rows[0]!).getByTestId('profile-hobby-remove'));
    expect(screen.getAllByTestId('profile-hobby-row')).toHaveLength(1);
  });

  it('is not dirty after loading a profile that has hobbies', async () => {
    fakeContent({
      profile: profile({
        hobbies: [{ icon: 'book', text: loc('Reading', 'Đọc'), displayOrder: 0 }],
      }),
    });
    renderApp('/profile');

    expect(await screen.findByTestId('profile-save')).toBeDisabled();
  });
});

describe('the availability line of the profile (lot 19)', () => {
  const stored = {
    heroRoleLine: loc('Back-end engineer', 'Kỹ sư back-end'),
    availabilityLine: loc('Remote', 'Từ xa'),
    cvNameLines: ['Sample', 'Person'],
    routeMap: [],
  };

  it('edits each language and keeps the rest of the showcase', async () => {
    const state = fakeContent({ profile: profile({ showcase: stored }) });
    const user = userEvent.setup();
    renderApp('/profile');

    const field = await screen.findByTestId('profile-availability-input');
    expect(field).toHaveValue('Remote');
    expect(screen.getByTestId('profile-availability-input-count')).toHaveTextContent('6');
    expect(field).toHaveAttribute('placeholder');
    await user.click(screen.getByTestId('profile-tabs-vi'));
    put(screen.getByTestId('profile-availability-input'), 'Hà Nội hoặc từ xa');
    await user.click(screen.getByTestId('profile-save'));

    await waitFor(() => expect(state.calls).toContain('update-profile'));
    expect(state.bodies.at(-1)).toMatchObject({
      showcase: { ...stored, availabilityLine: { en: 'Remote', vi: 'Hà Nội hoặc từ xa' } },
    });
  });

  it('sends no showcase when there is none and the line stays empty', async () => {
    const state = fakeContent();
    const user = userEvent.setup();
    renderApp('/profile');

    put(await screen.findByTestId('profile-statement-input'), 'Hello');
    await user.click(screen.getByTestId('profile-save'));

    await waitFor(() => expect(state.calls).toContain('update-profile'));
    expect(state.bodies.at(-1)).not.toHaveProperty('showcase');
  });
});

describe('the kind of an experience (U15)', () => {
  it('offers Freelance next to Work and Education, and shows the kind of a saved one', async () => {
    fakeContent({ experiences: [experience(1, { kind: 'freelance' })] });
    const user = userEvent.setup();
    renderApp('/experiences');

    expect(await screen.findByTestId('experience-role-text')).toHaveTextContent('Freelance');
    await user.click(screen.getByTestId('experience-new'));
    const kind = await screen.findByTestId('experience-kind');
    expect(
      within(kind)
        .getAllByRole('option')
        .map((option) => option.getAttribute('value')),
    ).toEqual(['Work', 'Freelance', 'Education']);
  });
});
