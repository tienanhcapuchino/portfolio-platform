import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';
import { ModalDialog } from './ModalDialog';
import type { MediaApi, MediaItem } from './mediaApi';

interface Choice {
  id: string;
  title: string;
  /** The cover the project has now, to warn that it is replaced. */
  coverMediaId: string | null;
}

export type CoverOutcome =
  | { kind: 'set'; project: string }
  | { kind: 'removed'; project: string }
  /** The image is gone: the dialog closes and the list refreshes. */
  | { kind: 'media-gone' };

type Load = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; choices: Choice[] };

/**
 * One dialog for the two cover actions of an image (BR5, BR6): "set" lists the projects outside the trash, "remove"
 * lists the projects that have this image as cover (also one in the trash, from the usages). The projects are a
 * `fieldset` of radio buttons named by a `legend`. A project that is gone or in the trash is said inline and the list
 * is read again, the dialog stays open.
 */
export function CoverDialog({
  mode,
  api,
  item,
  onDone,
  onClose,
}: {
  mode: 'set' | 'remove';
  api: MediaApi;
  item: MediaItem;
  onDone: (outcome: CoverOutcome) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [selected, setSelected] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<MessageKey | null>(null);
  const setting = mode === 'set';

  const read = useCallback(async () => {
    if (setting) {
      const result = await api.coverOptions();
      return result.kind === 'ok'
        ? result.data.map<Choice>((option) => ({
            id: option.id,
            title: option.title,
            coverMediaId: option.coverMediaId,
          }))
        : null;
    }
    const result = await api.usages(item.id);
    return result.kind === 'ok'
      ? result.data
          .filter((usage) => usage.kind === 'project')
          .map<Choice>((usage) => ({
            id: usage.id,
            title: usage.deleted
              ? `${usage.title} ${t('media.inUse.deletedProject')}`
              : usage.title,
            coverMediaId: item.id,
          }))
      : null;
  }, [api, item.id, setting, t]);

  useEffect(() => {
    let current = true;
    void read().then((choices) => {
      if (current) {
        setLoad(choices ? { status: 'ready', choices } : { status: 'failed' });
      }
    });
    return () => {
      current = false;
    };
  }, [read]);

  async function reload() {
    const choices = await read();
    setLoad(choices ? { status: 'ready', choices } : { status: 'failed' });
    setSelected(null);
  }

  async function confirm() {
    if (!selected || load.status !== 'ready') {
      return;
    }
    const project = load.choices.find((choice) => choice.id === selected);
    if (!project) {
      return;
    }
    setWorking(true);
    setMessage(null);
    const result = setting
      ? await api.setCover(selected, item.id)
      : await api.removeCover(selected);
    if (result.kind === 'ok') {
      onDone({ kind: setting ? 'set' : 'removed', project: project.title });
      return;
    }
    setWorking(false);
    if (result.kind === 'not-found' && result.target === 'media') {
      onDone({ kind: 'media-gone' });
    } else if (result.kind === 'not-found') {
      setMessage('media.cover.projectGone');
      await reload();
    } else if (result.kind === 'project-deleted') {
      setMessage('media.cover.projectDeleted');
      await reload();
    } else if (result.kind === 'failed') {
      setMessage(setting ? 'media.cover.failed' : 'media.removeCover.failed');
    }
  }

  const choices = load.status === 'ready' ? load.choices : [];
  const replaced = setting
    ? choices.find(
        (choice) =>
          choice.id === selected && choice.coverMediaId && choice.coverMediaId !== item.id,
      )
    : undefined;

  return (
    <ModalDialog
      titleId="media-cover-title"
      title={setting ? t('media.cover.title') : t('media.removeCover.title')}
      testId={setting ? 'media-cover-dialog' : 'media-remove-cover-dialog'}
      busy={working}
      onClose={onClose}
    >
      <div className="mt-2" aria-live="polite">
        {load.status === 'loading' && (
          <p className="text-sm" data-testid="media-cover-loading">
            {t('media.cover.loading')}
          </p>
        )}
        {load.status === 'failed' && (
          <div role="alert" data-testid="media-cover-load-failed">
            <p className="text-sm text-danger">{t('media.cover.loadFailed')}</p>
            <Button
              variant="ghost"
              className="mt-2 min-h-11"
              data-testid="media-cover-reload"
              onClick={() => void reload()}
            >
              {t('common.retry')}
            </Button>
          </div>
        )}
        {load.status === 'ready' && choices.length === 0 && (
          <p className="text-sm" data-testid="media-cover-none">
            {setting ? t('media.cover.none') : t('media.removeCover.none')}
          </p>
        )}
        {load.status === 'ready' && choices.length > 0 && (
          <fieldset className="border-0 p-0" data-testid="media-cover-choices">
            <legend className="mb-2 text-sm font-medium">
              {setting ? t('media.cover.legend') : t('media.removeCover.legend')}
            </legend>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {choices.map((choice, index) => (
                <li key={choice.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-sm hover:bg-muted">
                    <input
                      type="radio"
                      name="media-cover-project"
                      value={choice.id}
                      checked={selected === choice.id}
                      data-autofocus={index === 0 ? true : undefined}
                      data-testid="media-cover-choice"
                      onChange={() => setSelected(choice.id)}
                    />
                    <span className="break-words">{choice.title}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        {replaced && (
          <p className="mt-2 text-sm text-muted-foreground" data-testid="media-cover-replace-note">
            {t('media.cover.replaceNote')}
          </p>
        )}
        {message && (
          <p role="alert" className="mt-2 text-sm text-danger" data-testid="media-cover-error">
            {t(message)}
          </p>
        )}
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button
          variant="ghost"
          className="min-h-11"
          disabled={working}
          data-testid="media-cover-cancel"
          onClick={onClose}
        >
          {t('media.cover.cancel')}
        </Button>
        <Button
          className="min-h-11"
          disabled={working || !selected}
          data-testid="media-cover-confirm"
          onClick={() => void confirm()}
        >
          {setting
            ? working
              ? t('media.cover.setting')
              : t('media.cover.confirm')
            : working
              ? t('media.removeCover.removing')
              : t('media.removeCover.confirm')}
        </Button>
      </div>
    </ModalDialog>
  );
}
