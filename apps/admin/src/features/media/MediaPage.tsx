import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthProvider';
import { pageOf } from '@/features/messages/MessagesScreen';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { AltDialog } from './AltDialog';
import { ConfirmDeleteDialog } from './ConfirmDeleteDialog';
import type { DeleteOutcome } from './ConfirmDeleteDialog';
import { CoverDialog } from './CoverDialog';
import type { CoverOutcome } from './CoverDialog';
import { InUseDialog } from './InUseDialog';
import { MediaCard } from './MediaCard';
import type { CardAction } from './MediaCard';
import { MediaUploader } from './MediaUploader';
import { createMediaApi } from './mediaApi';
import type { MediaApi, MediaItem, MediaPage as Page, MediaResult, MediaUsage } from './mediaApi';

type Dialog =
  | { kind: 'delete'; item: MediaItem }
  | { kind: 'in-use'; item: MediaItem; usages: MediaUsage[] }
  | { kind: 'set-cover'; item: MediaItem }
  | { kind: 'remove-cover'; item: MediaItem }
  | { kind: 'alt'; item: MediaItem };

type List = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; data: Page };

/**
 * The media library (M1 to M7): the upload area, the grid of the images newest first with a pager, and the actions of
 * an image in dialogs. The page lives in the address (`?page=`). Every call goes through the session guard, so a 401
 * ends the session once (BR8.1). Nothing of an image is kept in the browser.
 */
export function MediaPage({ config }: { config: RuntimeConfig }) {
  const { t } = useI18n();
  const toast = useToast();
  const { sessionGuard } = useAuth();
  const [search, setSearch] = useSearchParams();
  const page = pageOf(search.get('page'));
  const [list, setList] = useState<List>({ status: 'loading' });
  const [version, setVersion] = useState(0);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const api = useMemo<MediaApi>(() => {
    const calls = createMediaApi(config);
    async function guarded<T>(run: () => Promise<MediaResult<T>>): Promise<MediaResult<T>> {
      const ended = sessionGuard();
      const result = await run();
      if (result.kind === 'unauthenticated') {
        ended();
      }
      return result;
    }
    return {
      list: (p) => guarded(() => calls.list(p)),
      upload: async (file, onProgress) => {
        const ended = sessionGuard();
        const result = await calls.upload(file, onProgress);
        if (result.kind === 'unauthenticated') {
          ended();
        }
        return result;
      },
      remove: (id) => guarded(() => calls.remove(id)),
      usages: (id) => guarded(() => calls.usages(id)),
      updateAlt: (id, vi, en) => guarded(() => calls.updateAlt(id, vi, en)),
      coverOptions: () => guarded(() => calls.coverOptions()),
      setCover: (p, m) => guarded(() => calls.setCover(p, m)),
      removeCover: (p) => guarded(() => calls.removeCover(p)),
    };
  }, [config, sessionGuard]);

  const imageBase = useMemo(
    () => new URL(config.apiUrl, window.location.origin).href.replace(/\/$/, ''),
    [config.apiUrl],
  );

  useEffect(() => {
    let current = true;
    void api.list(page).then((result) => {
      if (!current) {
        return;
      }
      setList(result.kind === 'ok' ? { status: 'ready', data: result.data } : { status: 'failed' });
    });
    return () => {
      current = false;
    };
  }, [api, page, version]);

  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  /** Closes the dialog and gives the focus back to the button that opened it, or to the heading when it is gone. */
  function closeDialog() {
    setDialog(null);
    window.setTimeout(() => {
      const button = opener.current;
      if (button?.isConnected) {
        button.focus();
      } else {
        heading.current?.focus();
      }
    }, 0);
  }

  function goTo(next: number) {
    setSearch(next <= 1 ? {} : { page: String(next) });
  }

  async function copy(item: MediaItem) {
    try {
      await navigator.clipboard.writeText(item.publicPath);
      toast.show(t('media.copied', { name: item.fileName }));
    } catch {
      toast.show(t('media.copyFailed'), { persistent: true });
    }
  }

  function onAction(action: CardAction, item: MediaItem, button: HTMLButtonElement) {
    opener.current = button;
    switch (action) {
      case 'copy':
        void copy(item);
        break;
      case 'set-cover':
        setDialog({ kind: 'set-cover', item });
        break;
      case 'remove-cover':
        setDialog({ kind: 'remove-cover', item });
        break;
      case 'alt':
        setDialog({ kind: 'alt', item });
        break;
      default:
        // An image that is used is not asked about: the places that use it are listed at once (the API refuses it all the same).
        if (item.usages && item.usages.length > 0) {
          setDialog({ kind: 'in-use', item, usages: item.usages });
        } else {
          setDialog({ kind: 'delete', item });
        }
    }
  }

  function onDeleted(item: MediaItem, outcome: DeleteOutcome) {
    if (outcome.kind === 'deleted') {
      toast.show(t('media.deleted', { name: item.fileName }));
      setDialog(null);
      // The page may be empty now: go back one page.
      if (list.status === 'ready' && list.data.items.length === 1 && page > 1) {
        goTo(page - 1);
      }
      refresh();
      heading.current?.focus();
    } else if (outcome.kind === 'gone') {
      toast.show(t('media.gone'));
      setDialog(null);
      refresh();
      heading.current?.focus();
    } else {
      // Used in the meantime: the usages dialog, and a fresh list so the count is right.
      setDialog({ kind: 'in-use', item, usages: outcome.usages });
      refresh();
    }
  }

  function onCover(outcome: CoverOutcome) {
    if (outcome.kind === 'set') {
      toast.show(t('media.cover.done', { project: outcome.project }));
    } else if (outcome.kind === 'removed') {
      toast.show(t('media.removeCover.done', { project: outcome.project }));
    } else {
      toast.show(t('media.gone'));
    }
    refresh();
    closeDialog();
  }

  const data = list.status === 'ready' ? list.data : null;
  const pages = data ? Math.max(1, Math.ceil(Number(data.total) / Number(data.pageSize))) : 1;

  return (
    <section
      aria-labelledby="media-heading"
      className="flex flex-col gap-4"
      data-testid="media-page"
    >
      <h1 id="media-heading" ref={heading} tabIndex={-1} className="text-xl font-semibold">
        {t('media.title')}
      </h1>
      <MediaUploader api={api} onUploaded={refresh} />

      {list.status === 'loading' && (
        <p role="status" data-testid="media-loading">
          {t('media.loading')}
        </p>
      )}
      {list.status === 'failed' && (
        <div role="alert" data-testid="media-load-failed">
          <p className="text-danger">{t('media.loadFailed')}</p>
          <Button
            variant="ghost"
            className="mt-2 min-h-11"
            data-testid="media-load-retry"
            onClick={refresh}
          >
            {t('common.retry')}
          </Button>
        </div>
      )}
      {data && data.items.length === 0 && (
        <p className="text-sm text-muted-foreground" data-testid="media-empty">
          {t('media.empty')}
        </p>
      )}
      {data && data.items.length > 0 && (
        <ul
          className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3 xl:grid-cols-4"
          aria-label={t('media.grid.label')}
          data-testid="media-grid"
        >
          {data.items.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              imageUrl={`${imageBase}${item.publicPath}`}
              onAction={onAction}
            />
          ))}
        </ul>
      )}
      {data && pages > 1 && (
        <nav
          aria-label={t('media.pager.label')}
          className="flex items-center justify-between gap-2"
          data-testid="media-pager"
        >
          <Button
            variant="ghost"
            className="min-h-11"
            disabled={page <= 1}
            data-testid="media-prev"
            onClick={() => goTo(page - 1)}
          >
            {t('media.pager.prev')}
          </Button>
          <span className="text-sm" data-testid="media-page-number">
            {t('media.pager.page', { page: String(data.page), pages: String(pages) })}
          </span>
          <Button
            variant="ghost"
            className="min-h-11"
            disabled={page >= pages}
            data-testid="media-next"
            onClick={() => goTo(page + 1)}
          >
            {t('media.pager.next')}
          </Button>
        </nav>
      )}

      {dialog?.kind === 'delete' && (
        <ConfirmDeleteDialog
          api={api}
          item={dialog.item}
          onDone={(outcome) => onDeleted(dialog.item, outcome)}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'in-use' && (
        <InUseDialog item={dialog.item} usages={dialog.usages} onClose={closeDialog} />
      )}
      {(dialog?.kind === 'set-cover' || dialog?.kind === 'remove-cover') && (
        <CoverDialog
          mode={dialog.kind === 'set-cover' ? 'set' : 'remove'}
          api={api}
          item={dialog.item}
          onDone={onCover}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'alt' && (
        <AltDialog
          api={api}
          item={dialog.item}
          onSaved={(saved) => {
            toast.show(t('media.alt.saved'));
            setList((current) =>
              current.status === 'ready'
                ? {
                    status: 'ready',
                    data: {
                      ...current.data,
                      items: current.data.items.map((i) => (i.id === saved.id ? saved : i)),
                    },
                  }
                : current,
            );
            closeDialog();
          }}
          onGone={() => {
            toast.show(t('media.gone'));
            refresh();
            closeDialog();
          }}
          onClose={closeDialog}
        />
      )}
    </section>
  );
}
