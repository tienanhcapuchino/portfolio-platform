import { useEffect, useRef } from 'react';
import type { KeyboardEvent, SyntheticEvent } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';

/**
 * The confirmation of a deletion (BR4.1), a modal `<dialog>` of the browser: it names the sender, the focus is on
 * Cancel, and Escape closes this dialog only. While the deletion runs nothing closes it.
 */
export function DeleteMessageDialog({
  name,
  deleting,
  onConfirm,
  onCancel,
}: {
  name: string;
  deleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) {
      return undefined;
    }
    // jsdom has no showModal; every browser the admin supports has it.
    if (typeof element.showModal === 'function') {
      element.showModal();
    } else {
      element.setAttribute('open', '');
    }
    element.querySelector<HTMLElement>('[data-testid="delete-cancel"]')?.focus();
    return () => {
      if (typeof element.close === 'function') {
        element.close();
      }
    };
  }, []);

  function cancel(event: SyntheticEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!deleting) {
      onCancel();
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      cancel(event);
    }
  }

  return (
    <dialog
      ref={dialog}
      role="alertdialog"
      aria-labelledby="delete-title"
      aria-describedby="delete-body"
      className="m-auto w-[calc(100vw-2rem)] max-w-sm rounded-lg border border-border bg-card p-4 text-card-foreground shadow-md backdrop:bg-foreground/40"
      data-testid="delete-dialog"
      onKeyDown={onKeyDown}
      onCancel={cancel}
    >
      <h2 id="delete-title" className="text-lg font-semibold">
        {t('messages.delete.title')}
      </h2>
      <p id="delete-body" className="mt-2 break-words text-sm">
        {t('messages.delete.body', { name })}
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button
          variant="ghost"
          className="min-h-11"
          disabled={deleting}
          data-testid="delete-cancel"
          onClick={onCancel}
        >
          {t('messages.delete.cancel')}
        </Button>
        <Button
          className="min-h-11"
          disabled={deleting}
          data-testid="delete-confirm"
          onClick={onConfirm}
        >
          {deleting ? t('messages.delete.deleting') : t('messages.delete.confirm')}
        </Button>
      </div>
    </dialog>
  );
}
