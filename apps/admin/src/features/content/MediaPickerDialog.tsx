import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthProvider';
import { createMediaApi } from '@/features/media/mediaApi';
import type { MediaItem, MediaPage } from '@/features/media/mediaApi';
import { ModalDialog } from '@/features/media/ModalDialog';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';

type Loaded = { key: string; data: MediaPage | null };

/** Where the page shows a library image: the API origin plus the public path (the same as the media screen). */
export function imageBaseOf(config: RuntimeConfig): string {
  return new URL(config.apiUrl, window.location.origin).href.replace(/\/$/, '');
}

/**
 * Picks one image of the library (BR4.7, BR4.8): nothing is typed, no address from outside is taken. The grid is the
 * list of the media screen, paged the same way; each image is a button named by its file name.
 */
export function MediaPickerDialog({
  config,
  title,
  validate,
  onPick,
  onClose,
}: {
  config: RuntimeConfig;
  title?: string;
  /** A reason to refuse an image (U11: a favicon must be square): the dialog stays open and shows it under the grid. */
  validate?: (item: MediaItem) => string | null;
  onPick: (item: MediaItem) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const { sessionGuard } = useAuth();
  const api = useMemo(() => createMediaApi(config), [config]);
  const base = useMemo(() => imageBaseOf(config), [config]);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const key = `${page}:${attempt}`;
  const loading = loaded?.key !== key;

  useEffect(() => {
    let current = true;
    const ended = sessionGuard();
    void api.list(page).then((result) => {
      if (result.kind === 'unauthenticated') {
        ended();
      }
      if (current) {
        setLoaded({ key, data: result.kind === 'ok' ? result.data : null });
      }
    });
    return () => {
      current = false;
    };
  }, [api, page, attempt, key, sessionGuard]);

  const data = loading ? null : (loaded?.data ?? null);
  const failed = !loading && loaded?.data === null;
  const pages = data
    ? Math.max(1, Math.ceil(Number(data.total) / Math.max(1, Number(data.pageSize))))
    : 1;

  return (
    <ModalDialog
      titleId="picker-title"
      title={title ?? t('content.picker.title')}
      testId="picker-dialog"
      size="lg"
      onClose={onClose}
    >
      <p className="mt-1 text-sm text-muted-foreground">{t('content.picker.hint')}</p>
      {loading && (
        <p role="status" className="mt-3 text-sm" data-testid="picker-loading">
          {t('common.loading')}
        </p>
      )}
      {failed && (
        <div role="alert" className="mt-3" data-testid="picker-failed">
          <p className="text-sm text-danger">{t('content.picker.failed')}</p>
          <Button
            variant="ghost"
            className="mt-2 min-h-11"
            data-testid="picker-retry"
            onClick={() => setAttempt((value) => value + 1)}
          >
            {t('common.retry')}
          </Button>
        </div>
      )}
      {data && data.items.length === 0 && (
        <p className="mt-3 text-sm text-muted-foreground" data-testid="picker-empty">
          {t('content.picker.empty')}
        </p>
      )}
      {data && data.items.length > 0 && (
        <ul
          className="m-0 mt-3 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 md:grid-cols-4"
          data-testid="picker-grid"
        >
          {data.items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="flex min-h-11 w-full flex-col gap-1 rounded-md border border-border p-1 text-left text-xs hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                data-testid="picker-item"
                onClick={() => {
                  const reason = validate?.(item) ?? null;
                  setRefusal(reason);
                  if (reason === null) {
                    onPick(item);
                  }
                }}
              >
                <img
                  src={`${base}${item.publicPath}`}
                  alt=""
                  loading="lazy"
                  className="aspect-video w-full rounded object-cover"
                />
                <span className="break-all">{item.fileName}</span>
                <span className="sr-only">{t('content.picker.choose')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {refusal && (
        <p role="alert" className="mt-3 text-sm text-danger" data-testid="picker-refusal">
          {refusal}
        </p>
      )}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            className="min-h-11"
            disabled={page <= 1}
            data-testid="picker-prev"
            onClick={() => setPage(page - 1)}
          >
            {t('content.pager.prev')}
          </Button>
          <span className="text-sm" data-testid="picker-page">
            {t('media.pager.page', { page: String(page), pages: String(pages) })}
          </span>
          <Button
            variant="ghost"
            className="min-h-11"
            disabled={page >= pages}
            data-testid="picker-next"
            onClick={() => setPage(page + 1)}
          >
            {t('content.pager.next')}
          </Button>
        </div>
        <Button variant="ghost" className="min-h-11" data-testid="picker-cancel" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      </div>
    </ModalDialog>
  );
}
