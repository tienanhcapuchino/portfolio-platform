import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { renderApp } from '../support/render';
import { problem, server } from '../support/server';
import { BASE, fakeContent, fakePreview, project, uuid } from './fakeContent';

beforeEach(() => {
  fakePreview();
});

const put = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

const status = () => screen.getByTestId('save-status');

/** Holds every request that matches until it is let go; then the fake api answers it as usual. */
function hold(method: 'put' | 'post', path: string) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let asked = 0;
  server.use(
    http[method](`${BASE}${path}`, async () => {
      asked += 1;
      await gate;
    }),
  );
  return { release: () => release(), asked: () => asked };
}

describe.each([
  {
    screenName: 'the profile',
    route: '/profile',
    path: '/profile',
    field: 'profile-headline-input',
    button: 'profile-save',
    call: 'update-profile',
    key: 'headline',
  },
  {
    screenName: 'a project',
    route: `/projects/${uuid(101)}`,
    path: '/projects/:id',
    field: 'project-title-input',
    button: 'project-save',
    call: `update-project ${uuid(101)}`,
    key: 'title',
  },
])('typing while $screenName is being saved (10e)', (page) => {
  it('keeps what was typed, not saved yet, and saves it next over the new version', async () => {
    const state = fakeContent({ projects: [project(1)] });
    const slow = hold('put', page.path);
    renderApp(page.route);

    put(await screen.findByTestId(page.field), 'A');
    fireEvent.click(screen.getByTestId(page.button));
    await waitFor(() => expect(slow.asked()).toBe(1));
    put(screen.getByTestId(page.field), 'AB');
    expect(screen.getByTestId(page.button)).toBeDisabled();
    fireEvent.click(screen.getByTestId(page.button));
    slow.release();

    await waitFor(() => expect(screen.getByTestId(page.button)).toBeEnabled());
    expect(slow.asked()).toBe(1);
    expect(screen.getByTestId(page.field)).toHaveValue('AB');
    expect(status()).toHaveAttribute('data-state', 'dirty');

    fireEvent.click(screen.getByTestId(page.button));
    await waitFor(() => expect(status()).toHaveAttribute('data-state', 'saved'));
    expect(state.calls.filter((call) => call === page.call)).toHaveLength(2);
    expect(state.match).toEqual(['1', '2']);
    expect(state.bodies.at(-1)).toMatchObject({ [page.key]: { en: 'AB' } });
    expect(screen.getByTestId(page.field)).toHaveValue('AB');
  });

  it('keeps the text when the save fails', async () => {
    fakeContent({ projects: [project(1)] });
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.put(`${BASE}${page.path}`, async () => {
        await gate;
        return problem(500, 'server');
      }),
    );
    renderApp(page.route);

    put(await screen.findByTestId(page.field), 'A');
    fireEvent.click(screen.getByTestId(page.button));
    put(screen.getByTestId(page.field), 'AB');
    release();

    await waitFor(() => expect(screen.getByTestId(page.button)).toBeEnabled());
    expect(screen.getByTestId(page.field)).toHaveValue('AB');
    expect(status()).not.toHaveAttribute('data-state', 'saved');
  });
});

describe('typing while a new project is being made (10e)', () => {
  it('opens the new project with what was typed, still to be saved', async () => {
    const state = fakeContent();
    const slow = hold('post', '/projects');
    renderApp('/projects/new');

    put(await screen.findByTestId('project-title-input'), 'First');
    put(screen.getByTestId('project-summary-input'), 'A summary');
    put(screen.getByTestId('project-body-text'), 'Body');
    fireEvent.click(screen.getByTestId('project-save'));
    await waitFor(() => expect(slow.asked()).toBe(1));
    put(screen.getByTestId('project-summary-input'), 'A longer summary');
    slow.release();

    await screen.findByRole('heading', { level: 1, name: 'First' });
    expect(screen.getByTestId('project-summary-input')).toHaveValue('A longer summary');
    expect(status()).toHaveAttribute('data-state', 'dirty');
    expect(state.calls.filter((call) => call === 'create-project')).toHaveLength(1);
  });
});
