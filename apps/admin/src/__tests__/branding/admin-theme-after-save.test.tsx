import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { installMedia } from '../support/media';
import { renderApp } from '../support/render';
import { PUBLIC_BRANDING_URL, server } from '../support/server';
import { fakeMedia, image } from '../media/fakeMedia';
import { fakeBranding, publicOf, settings } from './fakeBranding';

/**
 * U15, AC14: after the owner saves another colour set for the admin, the colours of the admin change at once and stay.
 * The public read that follows the save can be late, stale (a cache between the browser and the API keeps the old answer
 * for 60 s) or fail; none of the three may bring the old colours back, or drop to the default set.
 */
let screenMedia: ReturnType<typeof installMedia> | null = null;
const library = [image(1)];

beforeEach(() => {
  screenMedia = installMedia({ wide: true });
});

afterEach(() => {
  screenMedia?.uninstall();
  screenMedia = null;
  document.documentElement.removeAttribute('data-theme');
});

async function saveAdminTheme(theme: 'arc' | 'safety') {
  fakeMedia(library);
  const state = fakeBranding(library, settings({ adminTheme: 'blueprint', version: 1 }));
  const user = userEvent.setup();
  renderApp('/branding');
  await screen.findByTestId('branding-form');
  await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'blueprint'));
  return {
    state,
    user,
    save: async () => {
      await user.click(screen.getByTestId(`branding-theme-admin-${theme}`));
      await user.click(screen.getByTestId('branding-save'));
    },
  };
}

describe('the colours of the admin after a save (U15, AC14)', () => {
  it('change at once from the answer of the save, before the public read comes back', async () => {
    const { state, save } = await saveAdminTheme('arc');
    // The public read answers late: the colours must not wait for it.
    server.use(
      http.get(PUBLIC_BRANDING_URL, async () => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        return HttpResponse.json(publicOf(state.stored));
      }),
    );

    await save();

    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'arc'), {
      timeout: 300,
    });
  });

  it('stay when the public read returns the old answer (a stale cache)', async () => {
    const { state, save } = await saveAdminTheme('arc');
    const before = publicOf(state.stored);
    server.use(http.get(PUBLIC_BRANDING_URL, () => HttpResponse.json(before)));

    await save();

    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'arc'));
    await waitFor(() => expect(state.calls).toContain('put'));
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(document.documentElement).toHaveAttribute('data-theme', 'arc');
  });

  it('stay when the public read fails, and do not fall to the default set', async () => {
    const { save } = await saveAdminTheme('safety');
    server.use(http.get(PUBLIC_BRANDING_URL, () => new HttpResponse(null, { status: 503 })));

    await save();

    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'safety'));
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(document.documentElement).toHaveAttribute('data-theme', 'safety');
  });

  it('asks the server past any cache in between: the fresh read carries its own address', async () => {
    const { state, save } = await saveAdminTheme('arc');
    const before = state.publicRequests.length;

    await save();

    await waitFor(() => expect(state.publicRequests.length).toBeGreaterThan(before));
    const last = new URL(state.publicRequests[state.publicRequests.length - 1]!.url);
    expect(last.searchParams.get('fresh')).toMatch(/^\d+$/);
  });
});
