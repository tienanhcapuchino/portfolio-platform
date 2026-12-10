import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { renderApp } from '../support/render';
import {
  FAKE_PASSWORD,
  LOGIN_URL,
  OWNER_EMAIL,
  SETUP_KEY,
  SETUP_START_URL,
  SESSION_URL,
  problem,
  server,
} from '../support/server';

// A QR code that cannot be drawn must not take the setup down with it.
vi.mock('@/features/auth/QrCode', () => ({
  default: () => {
    throw new Error('the library failed');
  },
}));

describe('setup when the QR code cannot be drawn', () => {
  it('says so and leaves the typed key as the way in', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(
      http.get(SESSION_URL, () => problem(401, 'unauthenticated')),
      http.post(LOGIN_URL, () => HttpResponse.json({ next: 'setup' })),
      http.post(SETUP_START_URL, () => HttpResponse.json(SETUP_KEY)),
    );
    const user = userEvent.setup();
    renderApp('/login');
    await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
    await user.type(screen.getByTestId('login-password'), FAKE_PASSWORD);

    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('setup-qr-failed', {}, { timeout: 10000 })).toHaveTextContent(
      'Type the key by hand',
    );
    expect(screen.getByTestId('setup-secret')).toHaveTextContent(SETUP_KEY.secret);
    errors.mockRestore();
  });
});
