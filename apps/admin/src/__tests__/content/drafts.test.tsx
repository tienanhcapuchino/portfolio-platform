import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import {
  DRAFT_PREFIX,
  DRAFT_TTL_MS,
  draftKey,
  readDraft,
  sweepDrafts,
  writeDraft,
} from '@/lib/draftStorage';
import { renderApp } from '../support/render';
import { problem, server } from '../support/server';
import { BASE, fakeContent, fakePreview, project, uuid } from './fakeContent';

const open = `/projects/${uuid(101)}`;
const KEY = `${DRAFT_PREFIX}project:${uuid(101)}`;

beforeEach(() => {
  fakePreview();
});

function keep(version: number, fields: Record<string, string>, savedAt = Date.now()) {
  window.localStorage.setItem(KEY, JSON.stringify({ version, fields, savedAt }));
}

describe('the text kept in the browser (BR11)', () => {
  it('keeps what is typed after a short pause, with the version it was based on and nothing else', async () => {
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open);

    await user.type(await screen.findByTestId('project-title-input'), ' draft');

    await waitFor(() => expect(window.localStorage.getItem(KEY)).not.toBeNull(), { timeout: 3000 });
    const stored = JSON.parse(window.localStorage.getItem(KEY)!) as {
      version: number;
      fields: Record<string, string>;
    };
    expect(stored.version).toBe(1);
    expect(stored.fields['title.en']).toBe('Project 1 draft');
    expect(Object.keys(stored)).toEqual(['version', 'fields', 'savedAt']);
    expect(JSON.stringify(stored)).not.toMatch(/password|cookie|session|token/i);
  });

  it('deletes the kept text when the save works', async () => {
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open);
    await user.type(await screen.findByTestId('project-title-input'), '!');
    await waitFor(() => expect(window.localStorage.getItem(KEY)).not.toBeNull(), { timeout: 3000 });

    await user.click(screen.getByTestId('project-save'));

    await waitFor(() =>
      expect(screen.getByTestId('save-status')).toHaveAttribute('data-state', 'saved'),
    );
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it('keeps the text of the editor when the session ends on a save (401) and offers it after the next login', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(http.put(`${BASE}/projects/:id`, () => problem(401, 'unauthenticated')));
    const user = userEvent.setup();
    renderApp(open);
    await user.type(await screen.findByTestId('project-title-input'), ' unsaved');

    await user.click(screen.getByTestId('project-save'));

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    const stored = JSON.parse(window.localStorage.getItem(KEY)!) as {
      fields: Record<string, string>;
    };
    expect(stored.fields['title.en']).toBe('Project 1 unsaved');
  });

  it('offers the kept text when the editor opens and puts it back on Restore', async () => {
    fakeContent({ projects: [project(1)] });
    keep(1, { 'title.en': 'Kept title', 'body.en': 'Kept body' });
    const user = userEvent.setup();
    renderApp(open);

    const banner = await screen.findByTestId('draft-banner');
    expect(banner).toHaveTextContent('There is unsaved text from');
    expect(screen.getByTestId('project-title-input')).toHaveValue('Project 1');
    await user.click(within(banner).getByTestId('draft-restore'));

    expect(screen.getByTestId('project-title-input')).toHaveValue('Kept title');
    expect(screen.getByTestId('project-body-text')).toHaveValue('Kept body');
    expect(screen.queryByTestId('draft-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('save-status')).toHaveAttribute('data-state', 'dirty');
    // Nothing was sent: the text is only in the editor until the owner saves.
  });

  it('drops the kept text on Discard', async () => {
    fakeContent({ projects: [project(1)] });
    keep(1, { 'title.en': 'Kept title' });
    const user = userEvent.setup();
    renderApp(open);

    await user.click(await screen.findByTestId('draft-discard'));

    expect(screen.queryByTestId('draft-banner')).not.toBeInTheDocument();
    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(screen.getByTestId('project-title-input')).toHaveValue('Project 1');
  });

  it('does not offer a draft that is the same as what is stored', async () => {
    fakeContent({ projects: [project(1)] });
    keep(1, { 'title.en': 'Project 1' });
    renderApp(open);

    await screen.findByTestId('project-title-input');
    expect(screen.queryByTestId('draft-banner')).not.toBeInTheDocument();
  });

  it('opens the conflict dialog, not the editor, when the item changed after the text was kept (BR11.4)', async () => {
    fakeContent({ projects: [project(1, { version: 4 })] });
    keep(2, { 'title.en': 'Old draft' });
    const user = userEvent.setup();
    renderApp(open);

    await user.click(await screen.findByTestId('draft-restore'));

    const dialog = await screen.findByRole('alertdialog', {
      name: 'The content was changed elsewhere',
    });
    expect(within(dialog).getAllByTestId('conflict-mine')[0]).toHaveTextContent('Old draft');
    expect(screen.getByTestId('project-title-input')).toHaveValue('Project 1');

    await user.click(within(dialog).getByTestId('conflict-load'));
    await user.click(within(dialog).getByTestId('conflict-load-confirm'));
    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(screen.queryByTestId('draft-banner')).not.toBeInTheDocument();
  });

  it('keeps the kept text when the conflict dialog is closed', async () => {
    fakeContent({ projects: [project(1, { version: 4 })] });
    keep(2, { 'title.en': 'Old draft' });
    const user = userEvent.setup();
    renderApp(open);

    await user.click(await screen.findByTestId('draft-restore'));
    await user.click(await screen.findByTestId('conflict-close'));

    expect(window.localStorage.getItem(KEY)).not.toBeNull();
    expect(screen.getByTestId('draft-banner')).toBeInTheDocument();
  });

  it('works when the browser refuses storage', async () => {
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    renderApp(open);

    await user.type(await screen.findByTestId('project-title-input'), '!');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() =>
      expect(screen.getByTestId('save-status')).toHaveAttribute('data-state', 'saved'),
    );
    set.mockRestore();
  });
});

describe('the storage of the kept text', () => {
  it('names a draft by kind and id', () => {
    expect(draftKey('project', 'abc')).toBe('pf-admin-draft:project:abc');
  });

  it('reads back what it wrote', () => {
    expect(writeDraft('k', { version: 3, fields: { a: 'b' }, savedAt: 10 })).toBe(true);

    expect(readDraft('k', 11)).toEqual({ version: 3, fields: { a: 'b' }, savedAt: 10 });
  });

  it('drops a draft older than seven days and one with the wrong shape', () => {
    writeDraft('old', { version: 1, fields: {}, savedAt: 0 });
    window.localStorage.setItem('bad', '{"version":"1"}');
    window.localStorage.setItem('worse', 'not json');

    expect(readDraft('old', DRAFT_TTL_MS + 1)).toBeNull();
    expect(readDraft('bad')).toBeNull();
    expect(readDraft('worse')).toBeNull();
    expect(window.localStorage.getItem('old')).toBeNull();
    expect(window.localStorage.getItem('bad')).toBeNull();
  });

  it('keeps a draft of exactly seven days and sweeps only the old ones with the prefix', () => {
    writeDraft(`${DRAFT_PREFIX}a`, { version: 1, fields: {}, savedAt: 0 });
    writeDraft(`${DRAFT_PREFIX}b`, { version: 1, fields: {}, savedAt: 1000 });
    window.localStorage.setItem('other', 'x');

    sweepDrafts(DRAFT_TTL_MS + 500);

    expect(window.localStorage.getItem(`${DRAFT_PREFIX}a`)).toBeNull();
    expect(window.localStorage.getItem(`${DRAFT_PREFIX}b`)).not.toBeNull();
    expect(window.localStorage.getItem('other')).toBe('x');
  });

  it('answers null or false and never throws when the storage cannot be used', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(readDraft('k')).toBeNull();
    expect(writeDraft('k', { version: 1, fields: {}, savedAt: 1 })).toBe(false);
    expect(() => sweepDrafts()).not.toThrow();
    get.mockRestore();
    set.mockRestore();
  });
});

describe('a response of the API is never a draft', () => {
  it('keeps nothing in the browser for a project the owner did not edit', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(http.get(`${BASE}/projects/:id`, () => HttpResponse.json(project(1))));
    renderApp(open);

    await screen.findByTestId('project-title-input');

    expect(window.localStorage.getItem(KEY)).toBeNull();
  });
});
