import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/features/media/ModalDialog';
import { useI18n } from '@/i18n/I18nProvider';

export interface ConflictRow {
  id: string;
  label: string;
  mine: string;
  theirs: string;
}

/**
 * A save was refused because the item changed elsewhere (BR9.3): the text being written stays, and it is shown beside the
 * stored version. The owner either loads the stored version (after a second click that says the text is lost) or copies
 * their own text to merge by hand. The dialog is an alert dialog, so a screen reader says it without the focus moving first
 * (BR9.4); it closes without a choice only with the button that keeps the text.
 */
export function ConflictDialog({
  rows,
  onLoadLatest,
  onClose,
}: {
  rows: readonly ConflictRow[];
  onLoadLatest: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState<'none' | 'done' | 'failed'>('none');
  const differing = rows.filter((row) => row.mine !== row.theirs);
  const shown = differing.length > 0 ? differing : rows;

  async function copy() {
    const text = rows.map((row) => `${row.label}\n${row.mine}`).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied('done');
    } catch {
      setCopied('failed');
    }
  }

  return (
    <ModalDialog
      titleId="conflict-title"
      title={t('content.conflict.title')}
      testId="conflict-dialog"
      role="alertdialog"
      size="lg"
      onClose={onClose}
    >
      <p className="mt-2 text-sm" data-testid="conflict-body">
        {t('content.conflict.body')}
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-2" data-testid="conflict-columns">
        <h3 className="text-sm font-semibold">{t('content.conflict.mine')}</h3>
        <h3 className="hidden text-sm font-semibold md:block">{t('content.conflict.theirs')}</h3>
        {shown.map((row) => (
          <ConflictRowView key={row.id} row={row} />
        ))}
      </div>
      {copied !== 'none' && (
        <p
          role="status"
          className={copied === 'failed' ? 'mt-2 text-sm text-danger' : 'mt-2 text-sm'}
          data-testid="conflict-copy-status"
        >
          {copied === 'done' ? t('content.conflict.copied') : t('content.conflict.copyFailed')}
        </p>
      )}
      {confirming ? (
        <div className="mt-3 rounded-md border border-danger p-3" data-testid="conflict-confirm">
          <p className="text-sm font-semibold text-danger">{t('content.conflict.confirmLoad')}</p>
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <Button
              variant="ghost"
              className="min-h-11"
              data-autofocus
              data-testid="conflict-keep"
              onClick={() => setConfirming(false)}
            >
              {t('content.conflict.keep')}
            </Button>
            <Button className="min-h-11" data-testid="conflict-load-confirm" onClick={onLoadLatest}>
              {t('content.conflict.loadConfirm')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <Button
            variant="ghost"
            className="min-h-11"
            data-testid="conflict-copy"
            onClick={() => void copy()}
          >
            {t('content.conflict.copy')}
          </Button>
          <Button
            variant="ghost"
            className="min-h-11"
            data-testid="conflict-load"
            onClick={() => setConfirming(true)}
          >
            {t('content.conflict.load')}
          </Button>
          <Button
            className="min-h-11"
            data-autofocus
            data-testid="conflict-close"
            onClick={onClose}
          >
            {t('content.conflict.close')}
          </Button>
        </div>
      )}
    </ModalDialog>
  );
}

function ConflictRowView({ row }: { row: ConflictRow }) {
  const { t } = useI18n();
  return (
    <>
      <div className="min-w-0" data-testid="conflict-mine">
        <p className="text-xs text-muted-foreground">{row.label}</p>
        <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border p-2 text-sm">
          {row.mine === '' ? t('content.conflict.empty') : row.mine}
        </pre>
      </div>
      <div className="min-w-0" data-testid="conflict-theirs">
        <p className="text-xs text-muted-foreground md:sr-only">
          {t('content.conflict.theirs')} · {row.label}
        </p>
        <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border p-2 text-sm">
          {row.theirs === '' ? t('content.conflict.empty') : row.theirs}
        </pre>
      </div>
    </>
  );
}
