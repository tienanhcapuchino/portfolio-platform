import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import { formatDateTime } from './format';
import type { MessageDetail as Message } from './messagesApi';

export type DetailState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; message: Message };

/**
 * The open message (BR6.1): name, email, time and text as plain text with its line breaks; nothing is read as
 * HTML and no link is made. `onBack` is set below 1024 px, where this is the second step and takes the focus.
 */
export function MessageDetail({
  detail,
  busy,
  onBack,
  onRetry,
  onToggleRead,
  onDelete,
}: {
  detail: DetailState;
  /** The read state is being changed. */
  busy: boolean;
  onBack?: () => void;
  onRetry: () => void;
  onToggleRead: (message: Message) => void;
  onDelete: () => void;
}) {
  const { t, lang } = useI18n();
  const back = useRef<HTMLButtonElement>(null);
  const narrow = onBack !== undefined;

  useEffect(() => {
    if (narrow) {
      back.current?.focus();
    }
  }, [narrow]);

  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="message-detail">
      {onBack && (
        <button
          ref={back}
          type="button"
          className="min-h-11 self-start rounded-md px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          data-testid="detail-back"
          onClick={onBack}
        >
          {t('messages.back')}
        </button>
      )}
      {detail.status === 'loading' && (
        <div aria-busy="true" className="flex flex-col gap-2" data-testid="detail-loading">
          <p role="status" className="sr-only">
            {t('common.loading')}
          </p>
          <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
          <div className="h-24 animate-pulse rounded bg-muted" />
        </div>
      )}
      {detail.status === 'error' && (
        <div className="flex flex-col items-start gap-2" data-testid="detail-error">
          <p role="alert">{t('messages.detailFailed')}</p>
          <Button className="min-h-11" data-testid="detail-retry" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {detail.status === 'ready' && (
        <article className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground">
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">{t('messages.from')}</dt>
            <dd className="m-0 break-words font-semibold" data-testid="detail-name">
              {detail.message.name}
            </dd>
            <dt className="text-muted-foreground">{t('messages.email')}</dt>
            <dd className="m-0 break-words" data-testid="detail-email">
              {detail.message.email}
            </dd>
            <dt className="text-muted-foreground">{t('messages.receivedAt')}</dt>
            <dd className="m-0">
              <time dateTime={detail.message.receivedAt}>
                {formatDateTime(detail.message.receivedAt, lang)}
              </time>
            </dd>
          </dl>
          <p
            className="m-0 whitespace-pre-wrap break-words border-t border-border pt-3"
            data-testid="detail-body"
          >
            {detail.message.body}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              className="min-h-11 border border-border"
              disabled={busy}
              data-testid="toggle-read"
              onClick={() => onToggleRead(detail.message)}
            >
              {detail.message.read ? t('messages.markUnread') : t('messages.markRead')}
            </Button>
            <Button className="min-h-11" data-testid="delete-message" onClick={onDelete}>
              {t('messages.delete')}
            </Button>
          </div>
        </article>
      )}
    </div>
  );
}
