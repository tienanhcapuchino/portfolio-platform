import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/cn';

/** The number of unread messages: nothing at 0 or while it is not known, "99+" above 99 (BR7.1). */
export function UnreadBadge({ count, className }: { count: number | null; className?: string }) {
  const { t } = useI18n();
  if (!count) {
    return null;
  }
  const shown = count > 99 ? '99+' : String(count);
  return (
    <span
      className={cn(
        'inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground',
        className,
      )}
      data-testid="unread-badge"
    >
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only"> {t('messages.unreadCount', { count: shown })}</span>
    </span>
  );
}
