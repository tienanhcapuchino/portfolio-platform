import { Navigate, Outlet, Route, Routes } from 'react-router';
import { ToastProvider } from '@/components/Toast';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import type { AuthApi } from '@/features/auth/authApi';
import { LoginPage } from '@/features/auth/LoginPage';
import { RequireSession, SessionStatusGate } from '@/features/auth/SessionGate';
import { InboxProvider } from '@/features/messages/InboxProvider';
import { MediaPage } from '@/features/media/MediaPage';
import { MessagesScreen } from '@/features/messages/MessagesScreen';
import { AdminShell } from '@/features/shell/AdminShell';
import { HomePage } from '@/features/shell/HomePage';
import { I18nProvider } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from './lib/config';

/**
 * The admin: the login (L1), and behind a session the home page, the messages of the contact form and the media library.
 * It must be rendered inside a router. Every route but the login needs a session.
 */
export function App({ config, api }: { config: RuntimeConfig | null; api?: AuthApi }) {
  if (!config) {
    return (
      <main className="mx-auto max-w-xl p-6">
        <h1 className="text-xl font-semibold">Portfolio admin</h1>
        <p role="alert" className="text-danger" data-testid="admin-config-error">
          The runtime configuration is missing. Check /config.js.
        </p>
      </main>
    );
  }

  return (
    <I18nProvider>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider config={config} api={api}>
            <SessionStatusGate>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                {/* One frame for every page behind the session, so that it and the unread number stay. */}
                <Route
                  element={
                    <RequireSession>
                      <InboxProvider config={config}>
                        <AdminShell>
                          <Outlet />
                        </AdminShell>
                      </InboxProvider>
                    </RequireSession>
                  }
                >
                  <Route path="/" element={<HomePage />} />
                  <Route path="/messages/:id?" element={<MessagesScreen />} />
                  <Route path="/media" element={<MediaPage config={config} />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </SessionStatusGate>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}
