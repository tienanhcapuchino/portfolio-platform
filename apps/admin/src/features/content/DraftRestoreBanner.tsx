import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { StoredDraft } from '@/lib/draftStorage';

/** There is text of an earlier visit in this browser (BR11.1): restore it into the editor, or drop it. */
export function DraftRestoreBanner({
  draft,
  onRestore,
  onDiscard,
}: {
  draft: StoredDraft;
  onRestore: () => void;
  onDiscard: () => void;
}) {
  const { t, lang } = useI18n();
  const when = new Date(draft.savedAt).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB');
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted p-3 text-sm"
      data-testid="draft-banner"
    >
      <span>{t('content.draft.found', { when })}</span>
      <span className="flex gap-2">
        <Button className="min-h-11" data-testid="draft-restore" onClick={onRestore}>
          {t('content.draft.restore')}
        </Button>
        <Button
          variant="ghost"
          className="min-h-11"
          data-testid="draft-discard"
          onClick={onDiscard}
        >
          {t('content.draft.discard')}
        </Button>
      </span>
    </div>
  );
}
