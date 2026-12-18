import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/features/media/ModalDialog';
import { useI18n } from '@/i18n/I18nProvider';

/**
 * The settings are one record, so a version conflict is only told, not compared (BR26.6, Q5): "The settings changed
 * elsewhere" and two ways on. "Load the new version" says at once that what was chosen is lost; "Keep my values" closes
 * the box, takes the new version as the base and leaves the next Save to overwrite it on purpose. The box is an alert
 * dialog and the focus starts on the choice that loses nothing. Escape does the same as keeping the values.
 */
export function BrandingConflictDialog({
  onLoadNew,
  onKeep,
}: {
  onLoadNew: () => void;
  onKeep: () => void;
}) {
  const { t } = useI18n();
  return (
    <ModalDialog
      titleId="branding-conflict-title"
      title={t('branding.conflict.title')}
      testId="branding-conflict-dialog"
      role="alertdialog"
      onClose={onKeep}
    >
      <p className="mt-2 text-sm" data-testid="branding-conflict-body">
        {t('branding.conflict.body')}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{t('branding.conflict.keepHint')}</p>
      <p className="mt-2 text-sm font-semibold text-danger" data-testid="branding-conflict-warning">
        {t('branding.conflict.loadWarning')}
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button
          variant="ghost"
          className="min-h-11"
          data-testid="branding-conflict-load"
          onClick={onLoadNew}
        >
          {t('branding.conflict.load')}
        </Button>
        <Button
          className="min-h-11"
          data-autofocus
          data-testid="branding-conflict-keep"
          onClick={onKeep}
        >
          {t('branding.conflict.keep')}
        </Button>
      </div>
    </ModalDialog>
  );
}
