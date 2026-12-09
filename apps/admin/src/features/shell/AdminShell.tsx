import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useI18n } from '@/i18n/I18nProvider';
import { LanguageSwitch } from './LanguageSwitch';

/**
 * The smallest admin frame (BR6.2): a header with the logo, the `[VI|EN]` switch and the account menu
 * that signs out. It stands even while the account details load or fail to load (BR6.3). The sidebar,
 * the security block and the light/dark switch belong to the shell Unit.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const { logout } = useAuth();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);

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
    <div className="flex min-h-screen flex-col" data-testid="admin-shell">
      <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-3">
        <span className="font-semibold" data-testid="admin-logo">
          {t('app.name')}
        </span>
        <div className="relative flex items-center gap-3">
          <LanguageSwitch />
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
      <main className="mx-auto w-full max-w-5xl flex-1 p-6">{children}</main>
    </div>
  );
}
