import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { installMedia } from '../support/media';
import { renderApp } from '../support/render';
import { server } from '../support/server';
import { fakeMedia, image } from '../media/fakeMedia';
import { BRANDING_URL, fakeBranding, refOf, settings } from './fakeBranding';
import { ownerYear } from '@/lib/owner-year';

let screenMedia: ReturnType<typeof installMedia> | null = null;

beforeEach(() => {
  screenMedia = installMedia({ wide: true });
});

afterEach(() => {
  screenMedia?.uninstall();
  screenMedia = null;
  document.documentElement.removeAttribute('data-theme');
});

/** Three images: a wide one, a square one of 512 px (fit for a favicon) and another wide one. */
const library = [image(1), image(2, { width: 512, height: 512 }), image(3)];
const first = library[0]!;
const square = library[1]!;

const put = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

async function openPage(initial = settings()) {
  fakeMedia(library);
  const state = fakeBranding(library, initial);
  const user = userEvent.setup();
  renderApp('/branding');
  await screen.findByTestId('branding-form');
  return { state, user };
}

async function pickImage(user: ReturnType<typeof userEvent.setup>, field: string, index: number) {
  await user.click(screen.getByTestId(`branding-field-${field}`));
  const grid = await screen.findByTestId('picker-grid');
  await user.click(within(grid).getAllByTestId('picker-item')[index]!);
}

const status = () => screen.getByTestId('branding-status');

describe('opening the screen (BR26.1, BR26.4)', () => {
  it('opens from the sidebar with the four groups and nothing to save', async () => {
    fakeMedia(library);
    fakeBranding(library);
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByTestId('sidebar-branding'));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Appearance settings' }),
    ).toBeInTheDocument();
    for (const group of ['logo', 'favicon', 'theme', 'text']) {
      expect(screen.getByTestId(`branding-group-${group}`)).toBeInTheDocument();
      expect(screen.getByTestId(`branding-reset-${group}`)).toBeInTheDocument();
    }
    expect(status()).toHaveAttribute('data-state', 'clean');
    expect(screen.getByTestId('branding-theme-public-workshop')).toBeChecked();
    expect(screen.getByTestId('branding-mode-besideName')).toBeChecked();
  });

  it('says it is loading, then shows an error with Try again and no empty form', async () => {
    fakeMedia(library);
    const state = fakeBranding(library);
    state.getFails = 1;
    const user = userEvent.setup();
    renderApp('/branding');

    expect(await screen.findByTestId('branding-failed')).toHaveTextContent(
      'Could not load the appearance settings.',
    );
    expect(screen.queryByTestId('branding-form')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('branding-retry'));

    expect(await screen.findByTestId('branding-form')).toBeInTheDocument();
    expect(state.calls).toEqual(['get', 'get']);
  });

  it('shows the stored values in every group', async () => {
    await openPage(
      settings({
        siteName: 'Studio Anh',
        copyrightText: '© {year} {name}. All rights reserved.',
        logoDisplayMode: 'replacesName',
        publicTheme: 'blueprint',
        adminTheme: 'safety',
        publicLogo: { light: refOf(first), dark: null },
        favicon: refOf(square),
        version: 3,
      }),
    );

    expect(screen.getByTestId('branding-site-name')).toHaveValue('Studio Anh');
    expect(screen.getByTestId('branding-copyright')).toHaveValue(
      '© {year} {name}. All rights reserved.',
    );
    expect(screen.getByTestId('branding-mode-replacesName')).toBeChecked();
    expect(screen.getByTestId('branding-theme-public-blueprint')).toBeChecked();
    expect(screen.getByTestId('branding-theme-admin-safety')).toBeChecked();
    expect(screen.getByTestId('branding-own-public')).toBeChecked();
    expect(screen.getByTestId('branding-own-admin')).not.toBeChecked();
    expect(screen.getByTestId('branding-field-publicLogo-light-thumb')).toHaveAttribute(
      'src',
      expect.stringContaining(first.publicPath),
    );
    expect(screen.getByTestId('branding-field-favicon-thumb')).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'safety'));
  });
});

describe('editing and the preview (BR26.3)', () => {
  it.each([
    ['2026-12-31T16:30:00Z', 2026],
    ['2026-12-31T17:30:00Z', 2027],
  ])('previews the copyright with the year of the owner (%s)', async (now, year) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date(now));
      await openPage(settings({ siteName: 'Studio Anh', copyrightText: '© {year} {name}' }));

      expect(screen.getByTestId('preview-public-copyright')).toHaveTextContent(
        `© ${year} Studio Anh`,
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('marks the change as unsaved and draws it in the preview at once, with nothing sent', async () => {
    const { state, user } = await openPage();

    await user.type(screen.getByTestId('branding-site-name'), 'Studio Anh');

    expect(status()).toHaveAttribute('data-state', 'dirty');
    expect(status()).toHaveTextContent('Unsaved changes');
    expect(screen.getByTestId('preview-public-name')).toHaveTextContent('Studio Anh');
    expect(screen.getByTestId('preview-public-copyright')).toHaveTextContent(
      `© ${ownerYear()} Studio Anh`,
    );
    expect(state.calls).toEqual(['get']);
  });

  it('draws the chosen themes in the two drawings and the light or dark mode of the preview only', async () => {
    const { user } = await openPage();

    await user.click(screen.getByTestId('branding-theme-admin-arc'));
    await user.click(screen.getByTestId('branding-preview-dark'));

    const background = (testId: string) =>
      screen.getByTestId(testId).style.getPropertyValue('--pf-background');
    expect(background('branding-preview-admin')).toBe('#18161f');
    expect(background('branding-preview-public')).toBe('#1b1e21');
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('puts the logo in the drawing, next to the name or instead of it', async () => {
    const { user } = await openPage(settings({ sharedLogo: { light: refOf(first), dark: null } }));
    const drawing = screen.getByTestId('branding-preview-public');

    expect(drawing.querySelector('img')).not.toBeNull();
    expect(screen.getByTestId('preview-public-name')).toBeInTheDocument();

    await user.click(screen.getByTestId('branding-mode-replacesName'));

    expect(screen.queryByTestId('preview-public-name')).not.toBeInTheDocument();
  });

  it('hides the drawings from a screen reader and describes them in text', async () => {
    await openPage();

    expect(screen.getByTestId('branding-preview-public')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('branding-preview-admin')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('branding-preview')).toHaveTextContent(
      'Two illustrations of the public site and the admin',
    );
  });
});

describe('saving (BR21.1, BR21.3, BR26.5)', () => {
  it('sends the whole record once, with the version it read and only ids of images', async () => {
    const { state, user } = await openPage();

    await pickImage(user, 'sharedLogo-light', 0);
    expect(await screen.findByTestId('branding-field-sharedLogo-light-thumb')).toBeInTheDocument();
    expect(screen.queryByTestId('picker-dialog')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('branding-save'));

    await waitFor(() => expect(status()).toHaveAttribute('data-state', 'saved'));
    expect(status()).toHaveTextContent('Saved. The public site follows in a few seconds.');
    expect(state.matches).toEqual(['0']);
    expect(state.bodies[0]).toEqual({
      siteName: null,
      copyrightText: null,
      logoDisplayMode: 'besideName',
      publicTheme: 'workshop',
      adminTheme: 'workshop',
      sharedLogo: { light: { mediaId: first.id }, dark: null },
      publicLogo: { light: null, dark: null },
      adminLogo: { light: null, dark: null },
      favicon: null,
      closingTitle: { vi: null, en: null },
      closingText: { vi: null, en: null },
    });
  });

  it('sends one request for a double click and takes the new version for the next save', async () => {
    const { state, user } = await openPage();

    await user.type(screen.getByTestId('branding-site-name'), 'A');
    await user.dblClick(screen.getByTestId('branding-save'));
    await waitFor(() => expect(status()).toHaveAttribute('data-state', 'saved'));
    expect(state.calls.filter((call) => call === 'put')).toHaveLength(1);

    await user.type(screen.getByTestId('branding-site-name'), 'B');
    await user.click(screen.getByTestId('branding-save'));

    await waitFor(() => expect(state.matches).toEqual(['0', '1']));
    expect(state.stored.siteName).toBe('AB');
    expect(state.stored.version).toBe(2);
  });

  it('disables Save and says it is saving until the answer comes', async () => {
    const { user } = await openPage();
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.put(BRANDING_URL, async () => {
        await gate;
        return HttpResponse.json(settings({ siteName: 'A', version: 1 }));
      }),
    );

    await user.type(screen.getByTestId('branding-site-name'), 'A');
    await user.click(screen.getByTestId('branding-save'));

    expect(screen.getByTestId('branding-save')).toBeDisabled();
    expect(screen.getByTestId('branding-form')).toHaveAttribute('aria-busy', 'true');
    expect(status()).toHaveTextContent('Saving…');
    release();
    await waitFor(() => expect(status()).toHaveAttribute('data-state', 'saved'));
    expect(screen.getByTestId('branding-save')).toBeEnabled();
  });

  it('reads the public look again after a save so the sidebar changes at once (BR27.2)', async () => {
    const { state, user } = await openPage();
    await waitFor(() =>
      expect(screen.getByTestId('sidebar-brand-name')).toHaveTextContent('Tien Anh'),
    );
    const readsBefore = state.publicReads;

    await user.type(screen.getByTestId('branding-site-name'), 'Studio Anh');
    await user.click(screen.getByTestId('branding-save'));

    await waitFor(() =>
      expect(screen.getByTestId('sidebar-brand-name')).toHaveTextContent('Studio Anh'),
    );
    expect(state.publicReads).toBeGreaterThan(readsBefore);
  });

  it('keeps what was typed and says why when the save fails', async () => {
    const { state, user } = await openPage();
    server.use(http.put(BRANDING_URL, () => new HttpResponse(null, { status: 500 })));

    await user.type(screen.getByTestId('branding-site-name'), 'Keep me');
    await user.click(screen.getByTestId('branding-save'));

    await waitFor(() => expect(status()).toHaveAttribute('data-state', 'failed'));
    expect(status()).toHaveTextContent('Could not save. The values you chose are still here');
    expect(screen.getByTestId('branding-site-name')).toHaveValue('Keep me');
    expect(state.stored.version).toBe(0);
    expect(screen.getByTestId('branding-save')).toBeEnabled();
  });
});

describe('the groups (BR26.2)', () => {
  it('restores one group after a confirmation and applies nothing until Save', async () => {
    const { state, user } = await openPage(
      settings({
        publicTheme: 'blueprint',
        adminTheme: 'verdigris',
        siteName: 'Studio Anh',
        version: 2,
      }),
    );

    await user.click(screen.getByTestId('branding-reset-theme'));
    const dialog = await screen.findByTestId('branding-reset-dialog');
    expect(dialog).toHaveTextContent('Restore the group "Theme" to its defaults?');
    expect(dialog).toHaveTextContent('Nothing is applied until you press Save.');
    expect(screen.getByTestId('branding-reset-dialog-cancel')).toHaveFocus();
    await user.click(screen.getByTestId('branding-reset-dialog-confirm'));

    expect(screen.getByTestId('branding-theme-public-workshop')).toBeChecked();
    expect(screen.getByTestId('branding-theme-admin-workshop')).toBeChecked();
    expect(screen.getByTestId('branding-site-name')).toHaveValue('Studio Anh');
    expect(state.calls).toEqual(['get']);
    expect(status()).toHaveAttribute('data-state', 'dirty');

    await user.click(screen.getByTestId('branding-save'));
    await waitFor(() => expect(state.bodies).toHaveLength(1));
    expect(state.bodies[0]).toMatchObject({
      publicTheme: 'workshop',
      adminTheme: 'workshop',
      siteName: 'Studio Anh',
    });
  });

  it('keeps everything when the restore is cancelled', async () => {
    const { user } = await openPage(settings({ publicTheme: 'blueprint', version: 1 }));

    await user.click(screen.getByTestId('branding-reset-theme'));
    await user.click(await screen.findByTestId('branding-reset-dialog-cancel'));

    expect(screen.queryByTestId('branding-reset-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('branding-theme-public-blueprint')).toBeChecked();
    expect(status()).toHaveAttribute('data-state', 'clean');
  });

  it('restores the logos, the display mode and the own-logo boxes together', async () => {
    const { user } = await openPage(
      settings({
        logoDisplayMode: 'replacesName',
        sharedLogo: { light: refOf(first), dark: null },
        adminLogo: { light: refOf(square), dark: null },
        version: 1,
      }),
    );
    expect(screen.getByTestId('branding-own-admin')).toBeChecked();

    await user.click(screen.getByTestId('branding-reset-logo'));
    await user.click(await screen.findByTestId('branding-reset-dialog-confirm'));

    expect(screen.getByTestId('branding-mode-besideName')).toBeChecked();
    expect(screen.getByTestId('branding-field-sharedLogo-light-none')).toBeInTheDocument();
    expect(screen.getByTestId('branding-own-admin')).not.toBeChecked();
    expect(screen.queryByTestId('branding-field-adminLogo-light')).not.toBeInTheDocument();
  });

  it('drops the own logo of a site when its box is cleared', async () => {
    const { state, user } = await openPage(
      settings({ publicLogo: { light: refOf(first), dark: null }, version: 1 }),
    );

    await user.click(screen.getByTestId('branding-own-public'));
    await user.click(screen.getByTestId('branding-save'));

    await waitFor(() => expect(state.bodies).toHaveLength(1));
    expect(state.bodies[0]!.publicLogo).toEqual({ light: null, dark: null });
  });

  it('chooses a theme for each site on its own, as a group of radio buttons with a word for the choice', async () => {
    const { state, user } = await openPage();

    await user.click(screen.getByRole('radio', { name: 'Public site: Blueprint blue' }));

    expect(screen.getByTestId('branding-theme-public-blueprint')).toBeChecked();
    expect(screen.getByTestId('branding-theme-public-blueprint-state')).toHaveTextContent(
      'Selected',
    );
    expect(screen.getByTestId('branding-theme-admin-workshop')).toBeChecked();
    expect(screen.getByRole('group', { name: 'Theme of the Public site' })).toBeInTheDocument();
    await user.click(screen.getByTestId('branding-save'));
    await waitFor(() => expect(state.bodies).toHaveLength(1));
    expect(state.bodies[0]).toMatchObject({ publicTheme: 'blueprint', adminTheme: 'workshop' });
  });
});

describe('what the browser can already tell (BR21.3, BR23.1, BR25.1)', () => {
  it('refuses an unknown placeholder before it asks the server, names the pair and moves the focus', async () => {
    const { state, user } = await openPage();

    put(screen.getByTestId('branding-copyright'), '© {year} {foo}');

    expect(screen.getByTestId('branding-copyright-error')).toHaveTextContent(
      'The placeholder "{foo}" is not valid. Use only {year} and {name}.',
    );
    expect(screen.getByTestId('branding-group-text-flag')).toHaveTextContent('needs a fix');
    await user.click(screen.getByTestId('branding-save'));

    expect(state.calls).toEqual(['get']);
    expect(screen.getByTestId('branding-copyright')).toHaveFocus();
    expect(status()).toHaveTextContent('Some fields need a fix, so nothing was saved.');
  });

  it('counts a text longer than its limit', async () => {
    await openPage();

    put(screen.getByTestId('branding-site-name'), 'a'.repeat(121));

    expect(screen.getByTestId('branding-site-name-error')).toHaveTextContent(
      'At most 120 characters.',
    );
  });

  it('wants the light version before a dark one', async () => {
    const { state, user } = await openPage();

    await pickImage(user, 'sharedLogo-dark', 0);

    expect(await screen.findByTestId('branding-field-sharedLogo-dark-error')).toHaveTextContent(
      'Add the light version before the dark one.',
    );
    await user.click(screen.getByTestId('branding-save'));
    expect(state.calls).toEqual(['get']);
    expect(screen.getByTestId('branding-field-sharedLogo-dark')).toHaveFocus();
  });

  it('keeps the picker open and says why when the favicon is not square or too small', async () => {
    const { user } = await openPage();
    expect(screen.getByTestId('branding-field-favicon-slot')).toHaveTextContent(
      'A square image, at least 256 × 256 px.',
    );

    await user.click(screen.getByTestId('branding-field-favicon'));
    const grid = await screen.findByTestId('picker-grid');
    await user.click(within(grid).getAllByTestId('picker-item')[0]!);

    expect(screen.getByTestId('picker-refusal')).toHaveTextContent(
      'The image must be square and at least 256 × 256 px; this one is 1200 × 800 px.',
    );
    expect(screen.getByTestId('picker-dialog')).toBeInTheDocument();
    expect(screen.queryByTestId('branding-field-favicon-thumb')).not.toBeInTheDocument();

    await user.click(within(grid).getAllByTestId('picker-item')[1]!);

    expect(await screen.findByTestId('branding-field-favicon-thumb')).toBeInTheDocument();
    expect(screen.queryByTestId('picker-dialog')).not.toBeInTheDocument();
  });

  it('removes a chosen image with its own button', async () => {
    const { user } = await openPage(settings({ favicon: refOf(square), version: 1 }));

    await user.click(screen.getByTestId('branding-field-favicon-remove'));

    expect(screen.getByTestId('branding-field-favicon-none')).toBeInTheDocument();
    expect(status()).toHaveAttribute('data-state', 'dirty');
  });

  it('says an image that does not load, and lets the owner choose another', async () => {
    await openPage(settings({ sharedLogo: { light: refOf(first), dark: null }, version: 1 }));

    fireEvent.error(screen.getByTestId('branding-field-sharedLogo-light-thumb'));

    expect(screen.getByTestId('branding-field-sharedLogo-light-broken')).toHaveTextContent(
      'The image could not be loaded',
    );
    expect(screen.getByTestId('branding-field-sharedLogo-light')).toBeEnabled();
  });
});

describe('what the server says (BR21.3)', () => {
  it('marks the field and the group of a 422, moves the focus there and keeps every value', async () => {
    const { state, user } = await openPage();
    state.invalid = [{ field: 'copyrightText', code: 'unknown_placeholder', detail: '{foo}' }];

    await user.type(screen.getByTestId('branding-site-name'), 'Kept');
    put(screen.getByTestId('branding-copyright'), 'Hello');
    await user.click(screen.getByTestId('branding-save'));

    expect(await screen.findByTestId('branding-copyright-error')).toHaveTextContent(
      'The placeholder "{foo}" is not valid. Use only {year} and {name}.',
    );
    expect(screen.getByTestId('branding-group-text-flag')).toBeInTheDocument();
    expect(screen.getByTestId('branding-copyright')).toHaveFocus();
    expect(screen.getByTestId('branding-site-name')).toHaveValue('Kept');
    expect(status()).toHaveAttribute('data-state', 'invalid');
    expect(screen.getByTestId('branding-save')).toBeEnabled();

    put(screen.getByTestId('branding-copyright'), 'Hello again');
    expect(screen.queryByTestId('branding-copyright-error')).not.toBeInTheDocument();
  });

  it('gives a text for a code of the server it knows, and a general one for the rest', async () => {
    const { state, user } = await openPage();
    state.invalid = [
      { field: 'favicon', code: 'media_not_found' },
      { field: 'siteName', code: 'something_new' },
    ];

    await user.type(screen.getByTestId('branding-site-name'), 'X');
    await user.click(screen.getByTestId('branding-save'));

    expect(await screen.findByTestId('branding-field-favicon-error')).toHaveTextContent(
      'This image is no longer in the library, choose another one.',
    );
    expect(screen.getByTestId('branding-site-name-error')).toHaveTextContent(
      'This value is not valid yet.',
    );
  });

  it('only tells that the settings changed elsewhere and offers two ways on (BR26.6)', async () => {
    const { state, user } = await openPage(settings({ siteName: 'Old', version: 1 }));
    state.stored = settings({ siteName: 'Theirs', version: 2 });

    await user.clear(screen.getByTestId('branding-site-name'));
    await user.type(screen.getByTestId('branding-site-name'), 'Mine');
    await user.click(screen.getByTestId('branding-save'));

    const dialog = await screen.findByRole('alertdialog', {
      name: 'The settings changed elsewhere',
    });
    expect(within(dialog).queryByText('Theirs')).not.toBeInTheDocument();
    expect(screen.getByTestId('branding-conflict-warning')).toHaveTextContent(
      'The values you chose will be lost.',
    );
    expect(screen.getByTestId('branding-conflict-keep')).toHaveFocus();
    expect(within(dialog).getAllByRole('button')).toHaveLength(2);

    await user.click(screen.getByTestId('branding-conflict-keep'));

    expect(screen.queryByTestId('branding-conflict-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('branding-site-name')).toHaveValue('Mine');
    await user.click(screen.getByTestId('branding-save'));
    await waitFor(() => expect(state.matches).toEqual(['1', '2']));
    expect(state.stored.siteName).toBe('Mine');
  });

  it('loads the new version and drops what was typed when the owner asks for it', async () => {
    const { state, user } = await openPage(settings({ siteName: 'Old', version: 1 }));
    state.stored = settings({ siteName: 'Theirs', version: 2 });

    await user.type(screen.getByTestId('branding-site-name'), ' more');
    await user.click(screen.getByTestId('branding-save'));
    await user.click(await screen.findByTestId('branding-conflict-load'));

    expect(screen.getByTestId('branding-site-name')).toHaveValue('Theirs');
    expect(status()).toHaveAttribute('data-state', 'clean');
    await user.type(screen.getByTestId('branding-site-name'), '!');
    await user.click(screen.getByTestId('branding-save'));
    await waitFor(() => expect(state.matches).toEqual(['1', '2']));
  });

  it('reads the stored version again when the conflict carries none, and blocks Save if that fails', async () => {
    const { state, user } = await openPage(settings({ siteName: 'Old', version: 1 }));
    state.stored = settings({ siteName: 'Theirs', version: 2 });
    state.conflictWithoutCurrent = true;

    await user.type(screen.getByTestId('branding-site-name'), '!');
    await user.click(screen.getByTestId('branding-save'));
    state.getFails = 1;
    await user.click(await screen.findByTestId('branding-conflict-keep'));

    expect(await screen.findByTestId('branding-base-failed')).toHaveTextContent(
      'Could not update to the new version, try again.',
    );
    expect(screen.getByTestId('branding-save')).toBeDisabled();

    await user.click(screen.getByTestId('branding-base-retry'));
    await waitFor(() => expect(screen.getByTestId('branding-save')).toBeEnabled());
    await user.click(screen.getByTestId('branding-save'));

    await waitFor(() => expect(state.matches).toEqual(['1', '2']));
  });
});

describe('leaving with unsaved changes (BR26.4)', () => {
  it('asks before a link of the app is followed, and stays when asked to', async () => {
    const { user } = await openPage();
    await user.type(screen.getByTestId('branding-site-name'), 'A');

    await user.click(screen.getByTestId('sidebar-media'));

    const dialog = await screen.findByRole('alertdialog', { name: 'Discard unsaved changes?' });
    expect(within(dialog).getByTestId('branding-leave-stay')).toHaveFocus();
    await user.click(screen.getByTestId('branding-leave-stay'));

    expect(screen.queryByTestId('branding-leave-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('branding-site-name')).toHaveValue('A');
  });

  it('leaves when the changes are discarded', async () => {
    const { user } = await openPage();
    await user.type(screen.getByTestId('branding-site-name'), 'A');

    await user.click(screen.getByTestId('sidebar-media'));
    await user.click(await screen.findByTestId('branding-leave-discard'));

    expect(await screen.findByTestId('media-grid')).toBeInTheDocument();
    expect(screen.queryByTestId('branding-form')).not.toBeInTheDocument();
  });

  it('does not ask when nothing changed', async () => {
    const { user } = await openPage();

    await user.click(screen.getByTestId('sidebar-media'));

    expect(await screen.findByTestId('media-grid')).toBeInTheDocument();
    expect(screen.queryByTestId('branding-leave-dialog')).not.toBeInTheDocument();
  });

  it('warns when the tab is closed or reloaded, only while there is something to lose', async () => {
    const { user } = await openPage();
    const closing = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(closing()).toBe(false);

    await user.type(screen.getByTestId('branding-site-name'), 'A');

    expect(closing()).toBe(true);
  });
});

describe('texts and the media page', () => {
  it('has the same screen in Vietnamese', async () => {
    window.localStorage.setItem('pf-admin-lang', 'vi');
    await openPage();

    const heading = screen.getByRole('heading', { level: 1, name: 'Cài đặt giao diện' });
    expect(heading).toBeInTheDocument();
    expect(screen.getByTestId('branding-group-text')).toHaveTextContent('Tên site và bản quyền');
    expect(screen.getByTestId('branding-save')).toHaveTextContent('Lưu');
  });

  it('is named in the dialog that refuses to delete an image the settings use (BR22.5)', async () => {
    const media = fakeMedia([image(1)]);
    media.settings[image(1).id] = 'favicon, logo';
    const user = userEvent.setup();
    renderApp('/media');
    await screen.findByTestId('media-grid');

    const card = screen.getAllByTestId('media-card')[0]!;
    await user.click(within(card).getByTestId('media-card-menu'));
    await user.click(screen.getByTestId('media-action-delete'));
    await user.click(screen.getByTestId('media-delete-confirm'));

    const dialog = await screen.findByTestId('media-inuse-dialog');
    expect(within(dialog).getByTestId('media-inuse-item')).toHaveTextContent(
      'Appearance settings (Favicon, Logo)',
    );
    expect(within(dialog).getByTestId('media-inuse-settings-hint')).toHaveTextContent(
      'Remove the image from Appearance settings, then delete it.',
    );
  });
});
