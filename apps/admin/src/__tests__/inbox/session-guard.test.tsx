import { act, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { ToastProvider } from '@/components/Toast';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import type { Auth } from '@/features/auth/AuthProvider';
import type { AuthApi } from '@/features/auth/authApi';
import { I18nProvider } from '@/i18n/I18nProvider';
import { SESSION_BODY } from '../support/server';

const api: AuthApi = {
  getSession: () => Promise.resolve({ kind: 'ok', session: SESSION_BODY }),
  login: () => Promise.resolve({ kind: 'ok', next: 'verify' }),
  logout: () => Promise.resolve({ kind: 'ok' }),
  verify: () => Promise.resolve({ kind: 'ok' }),
  setupStart: () => Promise.resolve({ kind: 'unreachable' }),
  setupConfirm: () => Promise.resolve({ kind: 'unreachable' }),
  setupComplete: () => Promise.resolve({ kind: 'unreachable' }),
};

let auth: Auth;

function Probe() {
  const value = useAuth();
  useEffect(() => {
    auth = value;
  }, [value]);
  return <p data-testid="status">{value.state.status}</p>;
}

function renderAuth() {
  render(
    <I18nProvider>
      <ToastProvider>
        <AuthProvider config={{ apiUrl: '/', turnstileSiteKey: '' }} api={api}>
          <Probe />
        </AuthProvider>
      </ToastProvider>
    </I18nProvider>,
  );
}

const status = () => screen.getByTestId('status');

describe('ending a session on a 401', () => {
  it('ends it once, however many calls of that session answer 401', async () => {
    renderAuth();
    await waitFor(() => expect(status()).toHaveTextContent('authenticated'));
    const first = auth.sessionGuard();
    const second = auth.sessionGuard();

    act(() => {
      first();
      second();
    });

    expect(status()).toHaveTextContent('anonymous');
    expect(screen.getAllByTestId('toast')).toHaveLength(1);
  });

  it('does not end a newer session for the late 401 of an older one', async () => {
    renderAuth();
    await waitFor(() => expect(status()).toHaveTextContent('authenticated'));
    const old = auth.sessionGuard();
    await act(() => auth.logout());
    await act(() => auth.login('owner@example.test', 'x', ''));
    await act(() => auth.verify('totp', '123456'));
    expect(status()).toHaveTextContent('authenticated');

    act(() => old());

    expect(status()).toHaveTextContent('authenticated');
  });
});
