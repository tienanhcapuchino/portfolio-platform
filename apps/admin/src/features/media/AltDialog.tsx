import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import { ModalDialog } from './ModalDialog';
import type { MediaApi, MediaItem } from './mediaApi';

/** The longest description the API keeps, in each language (BR7.1). */
export const ALT_MAX = 300;

/** The description of an image in Vietnamese and in English, with a character counter for each (BR7). */
export function AltDialog({
  api,
  item,
  onSaved,
  onGone,
  onClose,
}: {
  api: MediaApi;
  item: MediaItem;
  onSaved: (item: MediaItem) => void;
  onGone: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [vi, setVi] = useState(item.altVi);
  const [en, setEn] = useState(item.altEn);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const tooLong = vi.length > ALT_MAX || en.length > ALT_MAX;

  async function save() {
    setSaving(true);
    setFailed(false);
    const result = await api.updateAlt(item.id, vi, en);
    if (result.kind === 'ok') {
      onSaved(result.data);
    } else if (result.kind === 'not-found') {
      onGone();
    } else {
      setSaving(false);
      setFailed(result.kind === 'failed');
    }
  }

  const field = (
    id: string,
    label: string,
    value: string,
    set: (value: string) => void,
    first: boolean,
  ) => (
    <div className="mt-3">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        aria-invalid={value.length > ALT_MAX}
        aria-describedby={`${id}-counter`}
        data-autofocus={first ? true : undefined}
        data-testid={id}
        onChange={(event) => set(event.target.value)}
      />
      <p
        id={`${id}-counter`}
        className={
          value.length > ALT_MAX ? 'mt-1 text-xs text-danger' : 'mt-1 text-xs text-muted-foreground'
        }
        data-testid={`${id}-counter`}
      >
        {value.length > ALT_MAX
          ? t('media.alt.tooLong')
          : t('media.alt.counter', { count: String(value.length) })}
      </p>
    </div>
  );

  return (
    <ModalDialog
      titleId="media-alt-title"
      title={t('media.alt.title')}
      testId="media-alt-dialog"
      busy={saving}
      onClose={onClose}
    >
      {field('media-alt-vi', t('media.alt.vi'), vi, setVi, true)}
      {field('media-alt-en', t('media.alt.en'), en, setEn, false)}
      {failed && (
        <p role="alert" className="mt-2 text-sm text-danger" data-testid="media-alt-error">
          {t('media.alt.failed')}
        </p>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button
          variant="ghost"
          className="min-h-11"
          disabled={saving}
          data-testid="media-alt-cancel"
          onClick={onClose}
        >
          {t('media.alt.cancel')}
        </Button>
        <Button
          className="min-h-11"
          disabled={saving || tooLong}
          data-testid="media-alt-save"
          onClick={() => void save()}
        >
          {saving ? t('media.alt.saving') : t('media.alt.save')}
        </Button>
      </div>
    </ModalDialog>
  );
}
