import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';

export type SaveState = 'clean' | 'dirty' | 'saving' | 'saved' | 'failed';

/**
 * One line that says where the text is: not saved, saving, saved (and that the public page follows in a few seconds,
 * BR12.1), or failed with Try again. It is a live region, so a screen reader says it without the focus moving.
 */
export function SaveStatus({ state, onRetry }: { state: SaveState; onRetry?: () => void }) {
  const { t } = useI18n();
  const text =
    state === 'dirty'
      ? t('content.save.dirty')
      : state === 'saving'
        ? t('content.save.saving')
        : state === 'saved'
          ? t('content.save.saved')
          : state === 'failed'
            ? t('content.save.failed')
            : '';
  return (
    <p
      role={state === 'failed' ? 'alert' : 'status'}
      aria-live={state === 'failed' ? 'assertive' : 'polite'}
      className={state === 'failed' ? 'text-sm text-danger' : 'text-sm text-muted-foreground'}
      data-testid="save-status"
      data-state={state}
    >
      {text}
      {state === 'failed' && onRetry && (
        <Button
          variant="ghost"
          className="ml-2 min-h-11"
          data-testid="save-retry"
          onClick={onRetry}
        >
          {t('common.retry')}
        </Button>
      )}
    </p>
  );
}
