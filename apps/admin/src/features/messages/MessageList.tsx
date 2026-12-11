import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/cn';
import { formatDate } from './format';
import type { MessagePage } from './messagesApi';

/**
 * One page of messages, newest first, as buttons in a `ul` (BR2.4): sender, excerpt, date and the unread mark,
 * never the email. Previous and Next show only when there is such a page.
 */
export function MessageList({
  data,
  selectedId,
  onSelect,
  onPage,
}: {
  data: MessagePage;
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onPage: (page: number) => void;
}) {
  const { t, lang } = useI18n();
  const page = Number(data.page);
  const pages = Math.max(1, Math.ceil(Number(data.total) / Number(data.pageSize)));

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="message-list">
        {data.items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={item.id === selectedId ? 'true' : undefined}
              className={cn(
                'flex w-full min-w-0 flex-col gap-1 rounded-md border border-border bg-card p-3 text-left text-sm text-card-foreground',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                item.id === selectedId && 'border-primary bg-muted',
              )}
              data-testid="message-row"
              data-message-id={item.id}
              onClick={() => onSelect(item.id)}
            >
              <span className="flex w-full items-baseline justify-between gap-2">
                <span className={cn('min-w-0 break-words', !item.read && 'font-semibold')}>
                  {!item.read && (
                    <>
                      <span
                        aria-hidden="true"
                        className="mr-2 inline-block size-2 rounded-full bg-primary"
                        data-testid="unread-dot"
                      />
                      <span className="sr-only">{t('messages.unreadMark')}. </span>
                    </>
                  )}
                  {item.name}
                </span>
                <time dateTime={item.receivedAt} className="shrink-0 text-xs text-muted-foreground">
                  {formatDate(item.receivedAt, lang)}
                </time>
              </span>
              <span className="line-clamp-2 break-words text-muted-foreground">{item.excerpt}</span>
            </button>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <nav
          aria-label={t('messages.pagination')}
          className="flex items-center justify-between gap-2 text-sm"
        >
          {page > 1 ? (
            <Button
              variant="ghost"
              className="min-h-11"
              data-testid="page-prev"
              onClick={() => onPage(page - 1)}
            >
              {t('messages.prev')}
            </Button>
          ) : (
            <span />
          )}
          <span data-testid="page-status">
            {t('messages.pageOf', { page: String(page), pages: String(pages) })}
          </span>
          {page < pages ? (
            <Button
              variant="ghost"
              className="min-h-11"
              data-testid="page-next"
              onClick={() => onPage(page + 1)}
            >
              {t('messages.next')}
            </Button>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
