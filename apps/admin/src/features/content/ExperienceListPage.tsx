import { useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { clearDraft } from '@/lib/draftStorage';
import { ConfirmDialog } from './ConfirmDialog';
import type { ExperienceDto } from './contentApi';
import { draftKeyOf } from './draftKeys';
import { failureText } from './issueText';
import { formatMonth } from './format';
import { experienceKindOf } from './limits';
import { ExperienceDialog } from './ExperienceDialog';
import { useContentApi } from './useContentApi';
import { useLoaded } from './useLoaded';

type Dialog =
  { kind: 'edit'; item: ExperienceDto | null } | { kind: 'delete'; item: ExperienceDto };

/** Where the item that moved ends: `from` goes to `to`, the others keep their order. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

/**
 * The experiences (BR6, BR14.5): the whole list in order, created, edited and deleted in dialogs, and re-ordered by dragging
 * or with the Up and Down buttons, which give the same result. The new order is one call with every id and version; a
 * refusal brings the list back from the server. What moved is said in a polite live region.
 */
export function ExperienceListPage({ config }: { config: RuntimeConfig }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const api = useContentApi(config);
  const loaded = useLoaded(() => api.listExperiences(), 'experiences');
  const data = loaded.result?.kind === 'ok' ? loaded.result.data : null;
  const [override, setOverride] = useState<{
    base: ExperienceDto[];
    items: ExperienceDto[];
  } | null>(null);
  const items = data ? (override && override.base === data ? override.items : data) : null;
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [reordering, setReordering] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const failed = loaded.result !== null && loaded.result.kind !== 'ok';

  const pick = (text: { vi: string | null; en: string | null }) =>
    (lang === 'vi' ? (text.vi ?? text.en) : (text.en ?? text.vi)) ?? '';

  function openDialog(next: Dialog, button: HTMLElement | null) {
    opener.current = button;
    setDialog(next);
  }

  function closeDialog() {
    setDialog(null);
    setDeleteError(null);
    window.setTimeout(() => {
      if (opener.current?.isConnected) opener.current.focus();
      else heading.current?.focus();
    }, 0);
  }

  async function move(from: number, to: number) {
    if (!items || !data || reordering || to < 0 || to >= items.length || from === to) return;
    const next = moved(items, from, to);
    const title = pick(items[from]!.organization);
    setOverride({ base: data, items: next });
    setAnnounce(
      t('content.experience.moved', {
        title,
        position: String(to + 1),
        total: String(next.length),
      }),
    );
    setReordering(true);
    const result = await api.reorderExperiences(
      next.map((entry) => ({ id: entry.id, version: Number(entry.version) })),
    );
    setReordering(false);
    if (result.kind === 'ok') {
      setOverride({ base: data, items: result.data });
    } else if (result.kind !== 'unauthenticated') {
      setOverride(null);
      setAnnounce('');
      toast.show(
        result.kind === 'conflict'
          ? t('content.experience.reorderConflict')
          : failureText(t, result),
        {
          persistent: true,
        },
      );
      loaded.reload();
    }
  }

  async function remove(item: ExperienceDto) {
    setDeleting(true);
    setDeleteError(null);
    const result = await api.deleteExperience(item.id, Number(item.version));
    setDeleting(false);
    if (result.kind === 'ok') {
      // The text kept in the browser for it goes with it (BR6.3).
      clearDraft(draftKeyOf('experience', item.id));
      setDialog(null);
      toast.show(t('content.toast.deleted', { title: pick(item.organization) }));
      loaded.reload();
      heading.current?.focus();
    } else if (result.kind === 'conflict' || result.kind === 'not-found') {
      setDialog(null);
      toast.show(failureText(t, result), { persistent: true });
      loaded.reload();
      heading.current?.focus();
    } else if (result.kind !== 'unauthenticated') {
      setDeleteError(failureText(t, result));
    }
  }

  function onDrop(event: DragEvent, to: number) {
    event.preventDefault();
    const from = dragFrom;
    setDragFrom(null);
    if (from !== null) void move(from, to);
  }

  return (
    <section
      aria-labelledby="experiences-heading"
      className="flex flex-col gap-4"
      data-testid="experiences-page"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1
          id="experiences-heading"
          ref={heading}
          tabIndex={-1}
          className="text-xl font-semibold focus:outline-none"
        >
          {t('content.experience.title')}
        </h1>
        <Button
          className="min-h-11"
          data-testid="experience-new"
          onClick={(event) => openDialog({ kind: 'edit', item: null }, event.currentTarget)}
        >
          {t('content.experience.new')}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{t('content.experience.hint')}</p>
      <p className="sr-only" role="status" aria-live="polite" data-testid="experience-announce">
        {announce}
      </p>

      {loaded.result === null && (
        <p role="status" data-testid="experiences-loading">
          {t('common.loading')}
        </p>
      )}
      {failed && (
        <div role="alert" data-testid="experiences-failed">
          <p className="text-danger">{t('content.list.loadFailed')}</p>
          <Button
            variant="ghost"
            className="mt-2 min-h-11"
            data-testid="experiences-retry"
            onClick={loaded.reload}
          >
            {t('common.retry')}
          </Button>
        </div>
      )}
      {items && items.length === 0 && (
        <div data-testid="experiences-empty">
          <p className="text-sm text-muted-foreground">{t('content.experience.empty')}</p>
        </div>
      )}
      {items && items.length > 0 && (
        <ol
          className="m-0 flex list-none flex-col gap-2 p-0"
          aria-label={t('content.experience.listLabel')}
          data-testid="experiences-list"
        >
          {items.map((entry, index) => {
            const title = pick(entry.organization);
            return (
              <li
                key={entry.id}
                draggable={!reordering}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
                data-testid="experience-row"
                onDragStart={() => setDragFrom(index)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => onDrop(event, index)}
                onDragEnd={() => setDragFrom(null)}
              >
                <div className="min-w-0">
                  <p className="break-words font-medium" data-testid="experience-title">
                    {title}
                  </p>
                  <p
                    className="break-words text-sm text-muted-foreground"
                    data-testid="experience-role-text"
                  >
                    {pick(entry.role)} ·{' '}
                    {experienceKindOf(entry.kind) === 'Education'
                      ? t('content.experience.education')
                      : experienceKindOf(entry.kind) === 'Freelance'
                        ? t('content.experience.freelance')
                        : t('content.experience.work')}
                  </p>
                  <p className="text-sm text-muted-foreground" data-testid="experience-period">
                    {formatMonth(entry.startMonth)} –{' '}
                    {entry.endMonth ? formatMonth(entry.endMonth) : t('content.experience.present')}
                    {entry.hideDates === true && (
                      <span data-testid="experience-dates-hidden">
                        {' · '}
                        {t('content.experience.datesHidden')}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Button
                    variant="ghost"
                    className="min-h-11"
                    disabled={index === 0 || reordering}
                    aria-label={t('content.experience.moveUp', { title })}
                    data-testid="experience-up"
                    onClick={() => void move(index, index - 1)}
                  >
                    {t('content.move.up')}
                  </Button>
                  <Button
                    variant="ghost"
                    className="min-h-11"
                    disabled={index === items.length - 1 || reordering}
                    aria-label={t('content.experience.moveDown', { title })}
                    data-testid="experience-down"
                    onClick={() => void move(index, index + 1)}
                  >
                    {t('content.move.down')}
                  </Button>
                  <Button
                    variant="ghost"
                    className="min-h-11"
                    aria-label={t('content.experience.editFor', { title })}
                    data-testid="experience-edit"
                    onClick={(event) =>
                      openDialog({ kind: 'edit', item: entry }, event.currentTarget)
                    }
                  >
                    {t('content.row.edit')}
                  </Button>
                  <Button
                    variant="ghost"
                    className="min-h-11 text-danger"
                    aria-label={t('content.experience.deleteFor', { title })}
                    data-testid="experience-delete"
                    onClick={(event) =>
                      openDialog({ kind: 'delete', item: entry }, event.currentTarget)
                    }
                  >
                    {t('content.experience.delete')}
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {dialog?.kind === 'edit' && (
        <ExperienceDialog
          api={api}
          item={dialog.item}
          onSaved={() => {
            toast.show(t('content.toast.saved'));
            closeDialog();
            loaded.reload();
          }}
          onGone={() => {
            toast.show(t('content.failure.gone'), { persistent: true });
            closeDialog();
            loaded.reload();
          }}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          testId="experience-delete-dialog"
          title={t('content.erase.title')}
          body={t('content.erase.experienceBody', { title: pick(dialog.item.organization) })}
          warning={t('content.erase.warning')}
          confirmLabel={t('content.experience.delete')}
          busy={deleting}
          failed={deleteError}
          onConfirm={() => void remove(dialog.item)}
          onClose={closeDialog}
        />
      )}
    </section>
  );
}
