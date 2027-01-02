import { Navigate, Outlet, Route, Routes } from 'react-router';
import { ToastProvider } from '@/components/Toast';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import type { AuthApi } from '@/features/auth/authApi';
import { LoginPage } from '@/features/auth/LoginPage';
import { RequireSession, SessionStatusGate } from '@/features/auth/SessionGate';
import { BrandingProvider } from '@/features/branding/BrandingProvider';
import { BrandingSettingsPage } from '@/features/branding/BrandingSettingsPage';
import { InboxProvider } from '@/features/messages/InboxProvider';
import { ExperienceListPage } from '@/features/content/ExperienceListPage';
import { ProfilePage } from '@/features/content/ProfilePage';
import { ProjectEditorPage } from '@/features/content/ProjectEditorPage';
import { ProjectListPage } from '@/features/content/ProjectListPage';
import { SitePageEditorPage } from '@/features/content/SitePageEditorPage';
import { SitePageListPage } from '@/features/content/SitePageListPage';
import { SkillListPage } from '@/features/content/SkillListPage';
import { CvStudioPage } from '@/features/cv-studio/CvStudioPage';
import { MediaPage } from '@/features/media/MediaPage';
import { MessagesScreen } from '@/features/messages/MessagesScreen';
import { AdminShell } from '@/features/shell/AdminShell';
import { HomePage } from '@/features/shell/HomePage';
import { I18nProvider } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from './lib/config';

/**
 * The admin: the login (L1), and behind a session the home page, the messages of the contact form, the media library and the content screens of U6.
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
      {/* The public look of the site is read once here for the theme, the sidebar and the sign-in page (U11). */}
      <BrandingProvider config={config}>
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
                    <Route path="/branding" element={<BrandingSettingsPage config={config} />} />
                    <Route path="/cv-studio" element={<CvStudioPage config={config} />} />
                    <Route path="/projects" element={<ProjectListPage config={config} />} />
                    <Route path="/projects/:id" element={<ProjectEditorPage config={config} />} />
                    <Route path="/pages" element={<SitePageListPage config={config} />} />
                    <Route path="/pages/:id" element={<SitePageEditorPage config={config} />} />
                    <Route path="/profile" element={<ProfilePage config={config} />} />
                    <Route path="/experiences" element={<ExperienceListPage config={config} />} />
                    <Route path="/skills" element={<SkillListPage config={config} />} />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </SessionStatusGate>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </BrandingProvider>
    </I18nProvider>
  );
}
