import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';

/** The eight pages that later Units add; at U4 they are only shown, dimmed (BR26.1). */
export const SIDEBAR_ITEMS: readonly MessageKey[] = [
  'nav.profile',
  'nav.experience',
  'nav.skills',
  'nav.projects',
  'nav.blog',
  'nav.media',
  'nav.messages',
  'nav.launchCheck',
];

/**
 * One dimmed item: `li > div role="link" aria-disabled="true"`. It is not a link and not a button, so Tab skips it
 * and a click does nothing; a screen reader reads the name and "Coming soon" (BR26.1).
 */
export function SidebarItem({ labelKey }: { labelKey: MessageKey }) {
  const { t } = useI18n();
  return (
    <li>
      <div
        role="link"
        aria-disabled="true"
        className="flex min-h-10 cursor-not-allowed items-center rounded-md px-3 text-sm text-muted-foreground opacity-60"
        data-testid="sidebar-item"
      >
        {t(labelKey)}
        <span className="sr-only"> ({t('nav.soon')})</span>
      </div>
    </li>
  );
}

/** The navigation of the admin: eight dimmed items and Sign out. Shown fixed from 1024 px and inside the drawer below it. */
export function Sidebar({
  onLogout,
  signingOut,
  logoutFailed,
}: {
  onLogout: () => void;
  signingOut: boolean;
  logoutFailed: boolean;
}) {
  const { t } = useI18n();
  return (
    <nav aria-label={t('nav.label')} className="flex flex-col gap-2" data-testid="sidebar">
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {SIDEBAR_ITEMS.map((key) => (
          <SidebarItem key={key} labelKey={key} />
        ))}
      </ul>
      <div className="border-t border-border pt-2">
        <Button
          variant="ghost"
          className="w-full justify-start"
          disabled={signingOut}
          data-testid="sidebar-logout"
          onClick={onLogout}
        >
          {signingOut ? t('shell.loggingOut') : t('shell.logout')}
        </Button>
        {logoutFailed && (
          <p
            role="alert"
            className="px-3 pt-1 text-sm text-danger"
            data-testid="sidebar-logout-error"
          >
            {t('shell.logoutFailed')}
          </p>
        )}
      </div>
    </nav>
  );
}
