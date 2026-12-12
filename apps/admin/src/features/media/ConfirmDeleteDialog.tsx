import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import { ModalDialog } from './ModalDialog';
import type { MediaApi, MediaItem, MediaUsage } from './mediaApi';

export type DeleteOutcome =
  { kind: 'deleted' } | { kind: 'gone' } | { kind: 'in-use'; usages: MediaUsage[] };

/**
 * The confirmation of a deletion (BR4.1): it names the file, the focus is on Cancel. A refusal because the image is
 * used does not close the page's list: it opens the dialog of the usages (BR4.2).
 */
export function ConfirmDeleteDialog({
  api,
  item,
  onDone,
  onClose,
}: {
  api: MediaApi;
  item: MediaItem;
  onDone: (outcome: DeleteOutcome) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setDeleting(true);
    setFailed(false);
    const result = await api.remove(item.id);
    if (result.kind === 'ok') {
      onDone({ kind: 'deleted' });
    } else if (result.kind === 'not-found') {
      onDone({ kind: 'gone' });
    } else if (result.kind === 'in-use') {
      onDone({ kind: 'in-use', usages: result.usages });
    } else {
      setDeleting(false);
      setFailed(result.kind === 'failed');
    }
  }

  return (
    <ModalDialog
      titleId="media-delete-title"
      title={t('media.delete.title')}
      testId="media-delete-dialog"
      role="alertdialog"
      busy={deleting}
      onClose={onClose}
    >
      <p className="mt-2 break-words text-sm" data-testid="media-delete-body">
        {t('media.delete.body', { name: item.fileName })}
      </p>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-danger" data-testid="media-delete-error">
          {t('media.deleteFailed')}
        </p>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button
          variant="ghost"
          className="min-h-11"
          disabled={deleting}
          data-autofocus
          data-testid="media-delete-cancel"
          onClick={onClose}
        >
          {t('media.delete.cancel')}
        </Button>
        <Button
          className="min-h-11"
          disabled={deleting}
          data-testid="media-delete-confirm"
          onClick={() => void confirm()}
        >
          {deleting ? t('media.delete.deleting') : t('media.delete.confirm')}
        </Button>
      </div>
    </ModalDialog>
  );
}
