import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/features/media/ModalDialog';
import { useI18n } from '@/i18n/I18nProvider';

/**
 * A question with two answers. Used for the moves that cannot be undone (BR3.4, BR6.3, BR7.2: the text says so) and for
 * moving a project to the trash. Cancel takes the focus first, so Enter does not destroy by accident.
 */
export function ConfirmDialog({
  testId,
  title,
  body,
  warning,
  confirmLabel,
  busy,
  failed,
  onConfirm,
  onClose,
}: {
  testId: string;
  title: string;
  body: string;
  /** A second sentence in the danger colour, e.g. "This cannot be undone." */
  warning?: string;
  confirmLabel: string;
  busy: boolean;
  /** A notice shown above the buttons when the call failed. */
  failed?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const titleId = `${testId}-title`;
  return (
    <ModalDialog
      titleId={titleId}
      title={title}
      testId={testId}
      role="alertdialog"
      busy={busy}
      onClose={onClose}
    >
      <p className="mt-2 break-words text-sm">{body}</p>
      {warning && (
        <p className="mt-2 text-sm font-semibold text-danger" data-testid={`${testId}-warning`}>
          {warning}
        </p>
      )}
      {failed && (
        <p role="alert" className="mt-2 text-sm text-danger" data-testid={`${testId}-error`}>
          {failed}
        </p>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <Button
          variant="ghost"
          className="min-h-11"
          disabled={busy}
          data-autofocus
          data-testid={`${testId}-cancel`}
          onClick={onClose}
        >
          {t('common.cancel')}
        </Button>
        <Button
          className="min-h-11"
          disabled={busy}
          data-testid={`${testId}-confirm`}
          onClick={onConfirm}
        >
          {busy ? t('common.working') : confirmLabel}
        </Button>
      </div>
    </ModalDialog>
  );
}
