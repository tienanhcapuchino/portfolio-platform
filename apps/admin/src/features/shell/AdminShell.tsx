import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useInbox } from '@/features/messages/InboxProvider';
import { UnreadBadge } from '@/features/messages/UnreadBadge';
import { useI18n } from '@/i18n/I18nProvider';
import { ThemeToggle } from '@/theme/ThemeProvider';
import { Drawer } from './Drawer';
import { LanguageSwitch } from './LanguageSwitch';
import { RecoveryWarning } from './RecoveryAlerts';
import { Sidebar } from './Sidebar';
import { useWideScreen } from './useWideScreen';

/**
 * The admin frame (BR26, BR29): a header with the logo, `[VI|EN]`, the light/dark button and the account menu; the
 * sidebar (fixed from 1024 px, a drawer below); the recovery warning under the header; and the main area, which does
 * not scroll sideways. It stands even while the account details load or fail to load (BR6.3). Landmarks: `header`,
 * `nav` (in the sidebar), `main`; the one `h1` belongs to the page inside.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const { state, logout } = useAuth();
  const { t } = useI18n();
  const wide = useWideScreen();
  const { unread } = useInbox();
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);
  const drawerShown = drawerOpen && !wide;
  const session = state.status === 'authenticated' ? state.session : null;

  async function signOut() {
    setSigningOut(true);
    setLogoutFailed(false);
    const ended = await logout();
    if (!ended) {
      setSigningOut(false);
      setLogoutFailed(true);
    }
  }

  return (
    <div data-testid="admin-shell">
      {/* While the drawer is open the page behind it cannot take the focus or be read (BR26.2). */}
      <div className="flex min-h-screen flex-col" inert={drawerShown}>
        <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 sm:gap-4 sm:px-6">
          <div className="flex items-center gap-2">
            {!wide && (
              <Button
                variant="ghost"
                className="relative"
                aria-haspopup="dialog"
                aria-expanded={drawerShown}
                data-testid="menu-button"
                onClick={() => setDrawerOpen(true)}
              >
                {t('nav.openMenu')}
                {/* Over the corner: in the row it would push the header past a 360 px screen. */}
                <UnreadBadge count={unread} className="absolute -right-1 -top-1" />
              </Button>
            )}
            <span className="font-semibold" data-testid="admin-logo">
              {t('app.name')}
            </span>
          </div>
          <div className="relative flex items-center gap-2">
            <LanguageSwitch />
            <ThemeToggle />
            <Button
              variant="ghost"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              data-testid="account-menu-button"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {t('shell.account')}
            </Button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-10 mt-1 flex min-w-48 flex-col gap-1 rounded-md border border-border bg-card p-2 shadow-md"
                data-testid="account-menu"
              >
                <Button
                  role="menuitem"
                  variant="ghost"
                  disabled={signingOut}
                  data-testid="logout-button"
                  onClick={() => void signOut()}
                >
                  {signingOut ? t('shell.loggingOut') : t('shell.logout')}
                </Button>
                {logoutFailed && (
                  <p role="alert" className="px-2 text-sm text-danger" data-testid="logout-error">
                    {t('shell.logoutFailed')}
                  </p>
                )}
              </div>
            )}
          </div>
        </header>
        <RecoveryWarning session={session} />
        <div className="flex min-w-0 flex-1">
          {wide && (
            <aside
              className="w-60 shrink-0 border-r border-border p-4"
              data-testid="sidebar-column"
            >
              <Sidebar
                onLogout={() => void signOut()}
                signingOut={signingOut}
                logoutFailed={logoutFailed}
              />
            </aside>
          )}
          {/* A screen marked `data-wide` (CV Studio: editor, PDF preview and colours side by side) gets more room. */}
          <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 overflow-x-hidden p-4 has-data-wide:max-w-[96rem] sm:p-6">
            {children}
          </main>
        </div>
      </div>
      {drawerShown && (
        <Drawer onClose={() => setDrawerOpen(false)}>
          <Sidebar
            onNavigate={() => setDrawerOpen(false)}
            onLogout={() => void signOut()}
            signingOut={signingOut}
            logoutFailed={logoutFailed}
          />
        </Drawer>
      )}
    </div>
  );
}
