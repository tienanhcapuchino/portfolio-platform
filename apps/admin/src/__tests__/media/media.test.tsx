import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { installMedia } from '../support/media';
import { renderApp } from '../support/render';
import { SESSION_URL, problem, server } from '../support/server';
import {
  COVER_URL,
  MEDIA_URL,
  PROJECT_A,
  PROJECT_B,
  fakeMedia,
  idOf,
  image,
  images,
} from './fakeMedia';

let screenMedia: ReturnType<typeof installMedia> | null = null;

beforeEach(() => {
  screenMedia = installMedia({ wide: true });
});

afterEach(() => {
  screenMedia?.uninstall();
  screenMedia = null;
});

const cards = () => screen.getAllByTestId('media-card');

async function openMenu(user: ReturnType<typeof userEvent.setup>, index: number, action: string) {
  await user.click(within(cards()[index]!).getByTestId('media-card-menu'));
  await user.click(screen.getByTestId(`media-action-${action}`));
}

describe('the page and the sidebar', () => {
  it('opens from the sidebar and shows the empty state with an upload area', async () => {
    fakeMedia([]);
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByTestId('sidebar-media'));

    expect(await screen.findByTestId('media-empty')).toHaveTextContent('There are no images yet.');
    expect(screen.getByRole('heading', { level: 1, name: 'Media library' })).toBeInTheDocument();
    expect(screen.getByTestId('media-file-input')).toHaveAttribute('multiple');
  });

  it('shows the images newest first with their size and where they are used, and pages with the address', async () => {
    fakeMedia([image(1, { usageCount: 2 }), ...images(30).slice(1)], 24);
    const user = userEvent.setup();
    renderApp('/media');

    await waitFor(() => expect(cards()).toHaveLength(24));
    expect(within(cards()[0]!).getByTestId('media-card-name')).toHaveTextContent('photo-1.png');
    expect(within(cards()[0]!).getByTestId('media-card-usage')).toHaveTextContent(
      'Used in 2 places',
    );
    expect(within(cards()[1]!).getByTestId('media-card-usage')).toHaveTextContent('Not used');
    expect(within(cards()[0]!).getByTestId('media-card-size')).toHaveTextContent(
      '1200×800, 146 KB',
    );
    expect(screen.getByTestId('media-page-number')).toHaveTextContent('Page 1 of 2');
    expect(screen.getByTestId('media-prev')).toBeDisabled();

    await user.click(screen.getByTestId('media-next'));

    await waitFor(() => expect(cards()).toHaveLength(6));
    expect(screen.getByTestId('media-next')).toBeDisabled();
  });

  it('names every place that uses an image and links each to where it is edited (a project in the trash is named without a link)', async () => {
    fakeMedia([
      image(1, {
        usageCount: 6,
        usages: [
          { kind: 'project', id: PROJECT_A, title: 'Project A', deleted: false },
          { kind: 'project', id: PROJECT_B, title: 'Project B', deleted: false },
          { kind: 'project', id: idOf(903), title: 'Old project', deleted: true },
          { kind: 'sitepage', id: idOf(904), title: 'Privacy', deleted: false },
          { kind: 'profile', id: idOf(905), title: 'Tien Anh', deleted: false },
        ],
      }),
      image(2),
    ]);
    renderApp('/media');

    const card = (await screen.findAllByTestId('media-card'))[0]!;
    const places = within(card).getAllByTestId('media-card-place');
    expect(places).toHaveLength(5);
    // Each place once: the label counts the places, not the usage rows (a project can use an image in two roles).
    expect(within(card).getByTestId('media-card-usage')).toHaveTextContent('Used in 5 places');
    const links = within(card).getAllByTestId('media-card-place-link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Project A', `/projects/${PROJECT_A}`],
      ['Project B', `/projects/${PROJECT_B}`],
      ['Privacy', `/pages/${idOf(904)}`],
      ['Tien Anh', '/profile'],
    ]);
    expect(places[2]).toHaveTextContent('Old project (project in the trash)');
    expect(within(places[2]!).queryByRole('link')).not.toBeInTheDocument();
    expect(places[3]).toHaveTextContent('Privacy (policy page)');
    expect(places[4]).toHaveTextContent('Tien Anh (profile)');
    expect(within(cards()[1]!).queryByTestId('media-card-places')).not.toBeInTheDocument();
  });

  it('folds the places after five behind a button that shows them all and folds them again', async () => {
    const many = Array.from({ length: 8 }, (_, index) => ({
      kind: 'project',
      id: idOf(950 + index),
      title: `Project ${index}`,
      deleted: false,
    }));
    fakeMedia([image(1, { usageCount: 8, usages: many })]);
    const user = userEvent.setup();
    renderApp('/media');

    const card = (await screen.findAllByTestId('media-card'))[0]!;
    expect(within(card).getAllByTestId('media-card-place')).toHaveLength(5);
    const toggle = within(card).getByTestId('media-card-places-toggle');
    expect(toggle).toHaveTextContent('Show 3 more');

    await user.click(toggle);
    expect(within(card).getAllByTestId('media-card-place')).toHaveLength(8);
    expect(toggle).toHaveTextContent('Show fewer');

    await user.click(toggle);
    expect(within(card).getAllByTestId('media-card-place')).toHaveLength(5);
  });

  it('has no toggle when the places fit', async () => {
    fakeMedia([
      image(1, {
        usageCount: 1,
        usages: [{ kind: 'project', id: PROJECT_A, title: 'Project A', deleted: false }],
      }),
    ]);
    renderApp('/media');

    const card = (await screen.findAllByTestId('media-card'))[0]!;
    expect(within(card).queryByTestId('media-card-places-toggle')).not.toBeInTheDocument();
  });

  it('opens the editor of that very project when its name is clicked', async () => {
    fakeMedia([
      image(1, {
        usageCount: 1,
        usages: [{ kind: 'project', id: PROJECT_B, title: 'Project B', deleted: false }],
      }),
    ]);
    const asked: string[] = [];
    server.use(
      http.get('*/api/admin/projects/:id', ({ params }) => {
        asked.push(String(params.id));
        return problem(404, 'not_found');
      }),
    );
    const user = userEvent.setup();
    renderApp('/media');

    await user.click(await screen.findByTestId('media-card-place-link'));

    await waitFor(() => expect(asked).toEqual([PROJECT_B]));
    expect(screen.queryByTestId('media-card')).not.toBeInTheDocument();
  });

  it('still shows the count, and no list, when an older API answers without the places', async () => {
    const old = image(1, { usageCount: 3 }) as Partial<ReturnType<typeof image>>;
    delete old.usages;
    fakeMedia([old as ReturnType<typeof image>]);
    renderApp('/media');

    const card = (await screen.findAllByTestId('media-card'))[0]!;
    expect(within(card).getByTestId('media-card-usage')).toHaveTextContent('Used in 3 places');
    expect(within(card).queryByTestId('media-card-places')).not.toBeInTheDocument();
  });

  it('says it cannot load and offers Try again', async () => {
    fakeMedia(images(1));
    server.use(http.get(MEDIA_URL, () => problem(503, 'storage_unavailable'), { once: true }));
    const user = userEvent.setup();
    renderApp('/media');

    await user.click(await screen.findByTestId('media-load-retry'));

    expect(await screen.findByTestId('media-grid')).toBeInTheDocument();
  });

  it('goes back to the sign in when the session is over', async () => {
    fakeMedia(images(1));
    server.use(http.get(MEDIA_URL, () => problem(401, 'session_expired')));
    renderApp('/media');

    expect(await screen.findByTestId('login-email')).toBeInTheDocument();
  });
});

describe('the upload', () => {
  const png = (name: string, size = 10) =>
    new File([new Uint8Array(size)], name, { type: 'image/png' });

  it('uploads one file after the other, keeps a failed one with its reason and Retry, and refreshes the list', async () => {
    const api = fakeMedia([]);
    let attempts = 0;
    server.use(
      http.post(MEDIA_URL, async ({ request }) => {
        // The body is read as text: undici refuses a File made by jsdom when it parses multipart form data.
        const body = await request.text();
        const fileName = /filename="([^"]*)"/.exec(body)?.[1] ?? '';
        api.calls.push(`upload ${fileName}`);
        api.headers.push(request.headers.get('x-portfolio-admin'));
        if (fileName === 'bad.svg') {
          return problem(415, 'unsupported_media_type');
        }
        if (fileName === 'flaky.png' && (attempts += 1) === 1) {
          return problem(503, 'storage_unavailable');
        }
        const created = image(api.items.length + 1, { fileName });
        api.items = [created, ...api.items];
        return HttpResponse.json(created, { status: 201 });
      }),
    );
    // A file dropped on the area does not pass through the `accept` filter of the file dialog, so the test skips it too.
    const user = userEvent.setup({ applyAccept: false });
    renderApp('/media');
    await screen.findByTestId('media-empty');

    await user.upload(screen.getByTestId('media-file-input'), [
      png('one.png'),
      new File(['<svg/>'], 'bad.svg', { type: 'image/svg+xml' }),
      png('flaky.png'),
    ]);

    await waitFor(() =>
      expect(screen.getAllByTestId('media-queue-item').map((row) => row.dataset.status)).toEqual([
        'done',
        'failed',
        'failed',
      ]),
    );
    const rows = screen.getAllByTestId('media-queue-item');
    expect(rows[1]).toHaveTextContent('this file type is not supported');
    expect(rows[2]).toHaveTextContent('the image storage is temporarily unavailable');
    expect(api.calls.filter((call) => call.startsWith('upload'))).toEqual([
      'upload one.png',
      'upload bad.svg',
      'upload flaky.png',
    ]);
    expect(api.headers.every((value) => value === '1')).toBe(true);
    expect(screen.getByTestId('media-announcement')).toHaveTextContent(
      'Could not upload flaky.png',
    );
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));

    await user.click(within(rows[2]!).getByTestId('media-retry'));

    await waitFor(() =>
      expect(screen.getAllByTestId('media-queue-item')[2]).toHaveAttribute('data-status', 'done'),
    );
    expect(screen.getByTestId('media-announcement')).toHaveTextContent('Uploaded flaky.png');
    await waitFor(() => expect(cards()).toHaveLength(2));
  });

  it('refuses a file over 5 MB without sending it, and gives each reason of the API its own text', async () => {
    const api = fakeMedia([]);
    const reasons: [number, string, string][] = [
      [400, 'validation_failed', 'not a valid image'],
      [413, 'file_too_large', 'larger than the 5 MB limit'],
      [422, 'image_too_large_to_process', 'too large to process'],
      [422, 'storage_quota_exceeded', 'the library is full'],
      [429, 'rate_limited', 'the server is busy'],
    ];
    let next = 0;
    server.use(
      http.post(MEDIA_URL, () => {
        const [status, code] = reasons[next++]!;
        return problem(status, code);
      }),
    );
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-empty');

    await user.upload(screen.getByTestId('media-file-input'), [
      png('huge.png', 5 * 1024 * 1024 + 1),
      ...reasons.map((_, index) => png(`file-${index}.png`)),
    ]);

    await waitFor(() => expect(screen.getAllByTestId('media-queue-item')).toHaveLength(6));
    await waitFor(() =>
      expect(
        screen.getAllByTestId('media-queue-item').every((row) => row.dataset.status === 'failed'),
      ).toBe(true),
    );
    const rows = screen.getAllByTestId('media-queue-item');
    expect(rows[0]).toHaveTextContent('larger than the 5 MB limit');
    expect(within(rows[0]!).queryByTestId('media-retry')).not.toBeInTheDocument();
    reasons.forEach(([, , text], index) => expect(rows[index + 1]).toHaveTextContent(text));
    expect(api.calls.some((call) => call.includes('huge'))).toBe(false);

    await user.click(within(rows[0]!).getByTestId('media-dismiss'));
    expect(screen.getAllByTestId('media-queue-item')).toHaveLength(5);
  });
});

describe('deleting an image', () => {
  it('asks first with the focus on Cancel; Escape and Cancel change nothing and give the focus back', async () => {
    const api = fakeMedia(images(2));
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await openMenu(user, 0, 'delete');

    const dialog = screen.getByRole('alertdialog', { name: 'Delete this image?' });
    expect(dialog).toHaveTextContent('photo-1.png');
    expect(screen.getByTestId('media-delete-cancel')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('media-delete-dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(within(cards()[0]!).getByTestId('media-card-menu')).toHaveFocus());
    expect(api.calls.filter((call) => call.startsWith('delete'))).toHaveLength(0);
  });

  it('deletes, says so and refreshes the list', async () => {
    const api = fakeMedia(images(2));
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await openMenu(user, 1, 'delete');
    await user.click(screen.getByTestId('media-delete-confirm'));

    expect(await screen.findByTestId('toast')).toHaveTextContent('Deleted photo-2.png');
    await waitFor(() => expect(cards()).toHaveLength(1));
    expect(api.calls).toContain(`delete ${idOf(2)}`);
    expect(api.headers).toEqual(['1']);
  });

  it('shows the projects that use the image when the API refuses with 409', async () => {
    fakeMedia(images(1));
    server.use(
      http.delete(`${MEDIA_URL}/:id`, () =>
        HttpResponse.json(
          {
            type: 'urn:portfolio:error:media_in_use',
            title: 'media_in_use',
            status: 409,
            code: 'media_in_use',
            traceId: 'abc',
            usages: [
              { kind: 'project', id: PROJECT_A, title: 'Project A', deleted: false },
              { kind: 'project', id: PROJECT_B, title: 'Old project', deleted: true },
            ],
          },
          { status: 409, headers: { 'content-type': 'application/problem+json' } },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await openMenu(user, 0, 'delete');
    await user.click(screen.getByTestId('media-delete-confirm'));

    const dialog = await screen.findByRole('alertdialog', {
      name: 'This image is in use and cannot be deleted',
    });
    const items = within(dialog).getAllByTestId('media-inuse-item');
    expect(items[0]).toHaveTextContent('Project A');
    expect(items[1]).toHaveTextContent('Old project');
    expect(items[1]).toHaveTextContent('project in the trash');
    expect(screen.getByTestId('media-inuse-close')).toHaveFocus();
    await user.click(screen.getByTestId('media-inuse-close'));
    expect(screen.queryByTestId('media-inuse-dialog')).not.toBeInTheDocument();
  });

  it('says so when the image is already gone and when the deletion fails', async () => {
    fakeMedia(images(2));
    server.use(
      http.delete(`${MEDIA_URL}/:id`, () => problem(404, 'not_found'), { once: true }),
      http.delete(`${MEDIA_URL}/:id`, () => problem(503, 'storage_unavailable'), { once: true }),
    );
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await openMenu(user, 0, 'delete');
    await user.click(screen.getByTestId('media-delete-confirm'));
    expect(await screen.findByTestId('toast')).toHaveTextContent('The image is gone.');

    await openMenu(user, 0, 'delete');
    await user.click(screen.getByTestId('media-delete-confirm'));
    expect(await screen.findByTestId('media-delete-error')).toHaveTextContent(
      'Could not delete the image.',
    );
    expect(screen.getByTestId('media-delete-dialog')).toBeInTheDocument();
  });
});

describe('the menu and the delete button of a card', () => {
  it('hangs the menu from its button and does not clip it inside the card', async () => {
    fakeMedia(images(2));
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await user.click(within(cards()[1]!).getByTestId('media-card-menu'));

    const card = cards()[1]!;
    expect(card.className).not.toContain('overflow-hidden');
    const menu = within(card).getByTestId('media-card-actions');
    expect(menu.className).toContain('top-full');
    // Every action can be reached, the last ones too.
    for (const action of ['copy', 'set-cover', 'alt', 'delete']) {
      expect(within(menu).getByTestId(`media-action-${action}`)).toBeVisible();
    }
  });

  it('opens upwards when there is not enough room under the button', async () => {
    fakeMedia(images(1));
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');
    const button = within(cards()[0]!).getByTestId('media-card-menu');
    const near = { top: window.innerHeight - 50, bottom: window.innerHeight - 6 } as DOMRect;
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(near);

    await user.click(button);

    expect(within(cards()[0]!).getByTestId('media-card-actions').className).toContain(
      'bottom-full',
    );
  });

  it('has a Delete button on the card itself, and asks before deleting an unused image', async () => {
    const api = fakeMedia(images(2));
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await user.click(within(cards()[1]!).getByTestId('media-card-delete'));

    expect(screen.getByRole('alertdialog', { name: 'Delete this image?' })).toHaveTextContent(
      'photo-2.png',
    );
    await user.click(screen.getByTestId('media-delete-confirm'));
    await waitFor(() => expect(api.calls).toContain(`delete ${idOf(2)}`));
  });

  it('lists where an image in use is used instead of asking, and sends no delete', async () => {
    const api = fakeMedia([
      image(1, {
        usageCount: 1,
        usages: [{ kind: 'project', id: PROJECT_A, title: 'Project A', deleted: false }],
      }),
    ]);
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await user.click(within(cards()[0]!).getByTestId('media-card-delete'));

    expect(await screen.findByTestId('media-inuse-dialog')).toBeInTheDocument();
    expect(screen.getByTestId('media-inuse-list')).toHaveTextContent('Project A');
    expect(screen.queryByTestId('media-delete-dialog')).not.toBeInTheDocument();
    expect(api.calls.filter((call) => call.startsWith('delete'))).toHaveLength(0);
  });
});

describe('the cover of a project', () => {
  it('lists the projects in a fieldset, warns when a cover is replaced and sets it', async () => {
    const api = fakeMedia(images(1));
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await openMenu(user, 0, 'set-cover');

    const dialog = await screen.findByRole('dialog', { name: 'Set as project cover' });
    expect(within(dialog).getByRole('group', { name: 'Choose a project' })).toBeInTheDocument();
    const choices = await within(dialog).findAllByTestId('media-cover-choice');
    expect(screen.getByTestId('media-cover-confirm')).toBeDisabled();
    await user.click(choices[1]!);
    expect(screen.getByTestId('media-cover-replace-note')).toBeInTheDocument();
    await user.click(choices[0]!);
    expect(screen.queryByTestId('media-cover-replace-note')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('media-cover-confirm'));

    expect(await screen.findByTestId('toast')).toHaveTextContent('Cover set for Project A');
    expect(api.calls).toContain(`set-cover ${PROJECT_A} ${idOf(1)}`);
    expect(screen.queryByTestId('media-cover-dialog')).not.toBeInTheDocument();
  });

  it('says inline when the project is in the trash or gone and keeps the dialog open', async () => {
    fakeMedia(images(1));
    server.use(
      http.put(COVER_URL, () => problem(409, 'project_deleted'), { once: true }),
      http.put(COVER_URL, () => problem(404, 'not_found'), { once: true }),
    );
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');
    await openMenu(user, 0, 'set-cover');

    await user.click((await screen.findAllByTestId('media-cover-choice'))[0]!);
    await user.click(screen.getByTestId('media-cover-confirm'));
    expect(await screen.findByTestId('media-cover-error')).toHaveTextContent('in the trash');

    await user.click((await screen.findAllByTestId('media-cover-choice'))[0]!);
    await user.click(screen.getByTestId('media-cover-confirm'));
    await waitFor(() =>
      expect(screen.getByTestId('media-cover-error')).toHaveTextContent('The project is gone.'),
    );
    expect(screen.getByTestId('media-cover-dialog')).toBeInTheDocument();
  });

  it('removes the cover from a project that uses the image', async () => {
    const api = fakeMedia([image(900, { usageCount: 1 })]);
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await openMenu(user, 0, 'remove-cover');
    const choices = await screen.findAllByTestId('media-cover-choice');
    expect(choices).toHaveLength(1);
    await user.click(choices[0]!);
    await user.click(screen.getByTestId('media-cover-confirm'));

    expect(await screen.findByTestId('toast')).toHaveTextContent('Cover removed from Project B');
    expect(api.calls).toContain(`remove-cover ${PROJECT_B}`);
  });

  it('offers "Remove from project cover" only for an image that a project uses', async () => {
    fakeMedia([
      image(1),
      image(2, {
        usageCount: 1,
        usages: [{ kind: 'project', id: PROJECT_A, title: 'Project A', deleted: false }],
      }),
      image(3, {
        usageCount: 1,
        usages: [{ kind: 'profile', id: idOf(905), title: 'Tien Anh', deleted: false }],
      }),
    ]);
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    for (const [index, offered] of [
      [0, false],
      [1, true],
      [2, false],
    ] as const) {
      await user.click(within(cards()[index]!).getByTestId('media-card-menu'));
      expect(screen.getByTestId('media-action-set-cover')).toBeInTheDocument();
      expect(screen.queryByTestId('media-action-remove-cover') !== null).toBe(offered);
      await user.keyboard('{Escape}');
    }
  });
});

describe('the description and the URL', () => {
  it('counts the characters, refuses more than 300 and saves both languages', async () => {
    const api = fakeMedia([image(1, { altVi: 'Ảnh', altEn: 'Photo' })]);
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await openMenu(user, 0, 'alt');
    const vi = screen.getByTestId('media-alt-vi');
    expect(vi).toHaveValue('Ảnh');
    expect(vi).toHaveFocus();
    expect(screen.getByTestId('media-alt-vi-counter')).toHaveTextContent('3 / 300');
    const en = screen.getByTestId('media-alt-en');
    await user.clear(en);
    await user.paste('x'.repeat(301));
    expect(screen.getByTestId('media-alt-en-counter')).toHaveTextContent('At most 300 characters.');
    expect(screen.getByTestId('media-alt-save')).toBeDisabled();
    await user.clear(en);
    await user.type(en, 'New photo');
    await user.click(screen.getByTestId('media-alt-save'));

    expect(await screen.findByTestId('toast')).toHaveTextContent('Description saved');
    expect(api.calls).toContain(`alt ${idOf(1)} Ảnh|New photo`);
    expect(within(cards()[0]!).getByTestId('media-card-image')).toHaveAttribute('alt', 'Ảnh');
  });

  it('copies the public path of the image', async () => {
    fakeMedia(images(1));
    const written: string[] = [];
    const user = userEvent.setup({ writeToClipboard: false });
    // After setup: user-event puts its own clipboard on `navigator` when it is set up.
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: (text: string) => Promise.resolve(void written.push(text)) },
    });
    renderApp('/media');
    await screen.findByTestId('media-grid');

    await openMenu(user, 0, 'copy');

    await waitFor(() => expect(written).toEqual([`/api/public/media/${idOf(1)}.webp`]));
    expect(await screen.findByTestId('toast')).toHaveTextContent('Copied the URL of photo-1.png');
  });

  it('keeps the session check: a 401 from an action ends the session', async () => {
    fakeMedia(images(1));
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');
    server.use(
      http.get(SESSION_URL, () => problem(401, 'session_expired')),
      http.delete(`${MEDIA_URL}/:id`, () => problem(401, 'session_expired')),
    );

    await openMenu(user, 0, 'delete');
    await user.click(screen.getByTestId('media-delete-confirm'));

    expect(await screen.findByTestId('login-email')).toBeInTheDocument();
  });
});
