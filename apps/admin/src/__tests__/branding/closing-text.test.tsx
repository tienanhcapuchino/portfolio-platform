import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { installMedia } from '../support/media';
import { renderApp } from '../support/render';
import { fakeMedia, image } from '../media/fakeMedia';
import { fakeBranding, settings } from './fakeBranding';

let screenMedia: ReturnType<typeof installMedia> | null = null;
beforeEach(() => {
  screenMedia = installMedia({ wide: true });
});
afterEach(() => {
  screenMedia?.uninstall();
  document.documentElement.removeAttribute('data-theme');
});

const put = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

async function openPage(initial = settings()) {
  fakeMedia([image(1)]);
  const state = fakeBranding([image(1)], initial);
  const user = userEvent.setup();
  renderApp('/branding');
  await screen.findByTestId('branding-form');
  return { state, user };
}

describe('the closing block of the home page (U15)', () => {
  it('shows the stored title and text of each language, and empty fields for none', async () => {
    await openPage(
      settings({
        closingTitle: { en: 'Hire me.', vi: 'Thuê tôi.' },
        closingText: { en: null, vi: 'Viết cho tôi.' },
      }),
    );

    expect(screen.getByTestId('branding-closing-title-en')).toHaveValue('Hire me.');
    expect(screen.getByTestId('branding-closing-title-vi')).toHaveValue('Thuê tôi.');
    expect(screen.getByTestId('branding-closing-text-en')).toHaveValue('');
    expect(screen.getByTestId('branding-closing-text-vi')).toHaveValue('Viết cho tôi.');
  });

  it('sends the four texts with a save, an empty one as null, and the whole record each time', async () => {
    const { state, user } = await openPage();

    put(screen.getByTestId('branding-closing-title-en'), '  Hire me.  ');
    put(screen.getByTestId('branding-closing-text-vi'), 'Viết cho tôi.');
    await user.click(screen.getByTestId('branding-save'));

    await waitFor(() => expect(state.bodies).toHaveLength(1));
    expect(state.bodies[0]).toMatchObject({
      closingTitle: { en: 'Hire me.', vi: null },
      closingText: { en: null, vi: 'Viết cho tôi.' },
    });
  });

  it('is cleared by the reset of the text group', async () => {
    const { state, user } = await openPage(
      settings({ closingTitle: { en: 'Hire me.', vi: null }, version: 1 }),
    );

    await user.click(screen.getByTestId('branding-reset-text'));
    await user.click(await screen.findByTestId('branding-reset-dialog-confirm'));
    expect(screen.getByTestId('branding-closing-title-en')).toHaveValue('');
    await user.click(screen.getByTestId('branding-save'));

    await waitFor(() => expect(state.bodies).toHaveLength(1));
    expect(state.bodies[0]).toMatchObject({ closingTitle: { en: null, vi: null } });
  });
});
