import { NavLink } from 'react-router';
import { Button } from '@/components/ui/button';
import { SidebarBrand, SidebarFooter } from '@/features/branding/BrandMarks';
import { useInbox } from '@/features/messages/InboxProvider';
import { UnreadBadge } from '@/features/messages/UnreadBadge';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';
import { cn } from '@/lib/cn';

/** The pages of the sidebar in order. Those with a path exist; the others are only shown, dimmed (BR26.1). */
export const SIDEBAR_ITEMS: readonly { key: MessageKey; to?: string }[] = [
  { key: 'nav.profile', to: '/profile' },
  { key: 'nav.experience', to: '/experiences' },
  { key: 'nav.skills', to: '/skills' },
  { key: 'nav.projects', to: '/projects' },
  { key: 'nav.pages', to: '/pages' },
  { key: 'nav.blog' },
  { key: 'nav.media', to: '/media' },
  { key: 'nav.branding', to: '/branding' },
  { key: 'nav.cvStudio', to: '/cv-studio' },
  { key: 'nav.messages', to: '/messages' },
  { key: 'nav.launchCheck' },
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

/** A page of the sidebar without a number: a link, the current one in bold. */
function PageLink({
  labelKey,
  to,
  onNavigate,
}: {
  labelKey: MessageKey;
  to: string;
  onNavigate?: () => void;
}) {
  const { t } = useI18n();
  return (
    <li>
      <NavLink
        to={to}
        onClick={onNavigate}
        className={({ isActive }) =>
          cn(
            'flex min-h-11 items-center rounded-md px-3 text-sm hover:bg-muted',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
            isActive && 'bg-muted font-semibold',
          )
        }
        data-testid={`sidebar-${to.slice(1)}`}
      >
        {t(labelKey)}
      </NavLink>
    </li>
  );
}

/** The Messages page, with the number of unread messages. */
function MessagesLink({
  labelKey,
  to,
  onNavigate,
}: {
  labelKey: MessageKey;
  to: string;
  onNavigate?: () => void;
}) {
  const { t } = useI18n();
  const { unread } = useInbox();
  return (
    <li>
      <NavLink
        to={to}
        onClick={onNavigate}
        className={({ isActive }) =>
          cn(
            'flex min-h-11 items-center justify-between gap-2 rounded-md px-3 text-sm hover:bg-muted',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
            isActive && 'bg-muted font-semibold',
          )
        }
        data-testid="sidebar-messages"
      >
        {t(labelKey)}
        <UnreadBadge count={unread} />
      </NavLink>
    </li>
  );
}

/**
 * The navigation of the admin: its pages and Sign out. Shown fixed from 1024 px and inside the drawer below it,
 * which `onNavigate` closes.
 */
export function Sidebar({
  onLogout,
  signingOut,
  logoutFailed,
  onNavigate,
}: {
  onLogout: () => void;
  signingOut: boolean;
  logoutFailed: boolean;
  onNavigate?: () => void;
}) {
  const { t } = useI18n();
  return (
    <nav aria-label={t('nav.label')} className="flex flex-col gap-2" data-testid="sidebar">
      <SidebarBrand />
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {SIDEBAR_ITEMS.map(({ key, to }) =>
          to && key === 'nav.messages' ? (
            <MessagesLink key={key} labelKey={key} to={to} onNavigate={onNavigate} />
          ) : to ? (
            <PageLink key={key} labelKey={key} to={to} onNavigate={onNavigate} />
          ) : (
            <SidebarItem key={key} labelKey={key} />
          ),
        )}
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
      <SidebarFooter />
    </nav>
  );
}
