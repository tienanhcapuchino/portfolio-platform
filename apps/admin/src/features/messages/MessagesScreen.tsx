import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { useWideScreen } from '@/features/shell/useWideScreen';
import { useI18n } from '@/i18n/I18nProvider';
import { DeleteMessageDialog } from './DeleteMessageDialog';
import { useInbox } from './InboxProvider';
import { MessageDetail } from './MessageDetail';
import type { DetailState } from './MessageDetail';
import { MessageList } from './MessageList';
import type { MessageDetail as Message, MessagePage } from './messagesApi';

/** The largest page the API reads; a larger number in the address is a page past the end all the same. */
const LAST_PAGE = 2_147_483_647;

/** The page of the address: a whole number from 1, anything else is page 1 (BR2.2). */
export function pageOf(value: string | null): number {
  if (!value || !/^\d+$/.test(value)) {
    return 1;
  }
  return Math.min(Math.max(Number(value), 1), LAST_PAGE);
}

const listUrl = (page: number) => `/messages?page=${page}`;
const detailUrl = (id: string, page: number) => `/messages/${encodeURIComponent(id)}?page=${page}`;

interface ReadChange {
  id: string;
  read: boolean;
}

/** A list read before a change of the read state was answered must not undo it. */
function withChanges(data: MessagePage, changes: readonly ReadChange[]): MessagePage {
  return changes.reduce(
    (page, change) => ({
      ...page,
      items: page.items.map((item) =>
        item.id === change.id ? { ...item, read: change.read } : item,
      ),
    }),
    data,
  );
}

function without(data: MessagePage, id: string): MessagePage {
  const items = data.items.filter((item) => item.id !== id);
  return items.length === data.items.length
    ? data
    : { ...data, items, total: Number(data.total) - 1 };
}

/** Where the focus goes once the list shows: the row of a message, or the row at a place (BR7.3). */
type FocusTarget = { id: string } | { index: number };

/**
 * The messages of the contact form (W1 to W5). The page number and the open message live in the address
 * (BR7.2). From 1024 px the list and the message stand side by side; below it they are two steps (BR7.3).
 * Choosing a message, the open one again too, loads it and marks it as read (BR3.1, BR3.3). Nothing of a
 * message is stored in the browser (NFR1.6).
 */
export function MessagesScreen() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const wide = useWideScreen();
  const { api, refreshUnread } = useInbox();
  const toast = useToast();
  const { t } = useI18n();
  const page = pageOf(search.get('page'));

  const [list, setList] = useState<{ page: number; data: MessagePage | null } | null>(null);
  const [listVersion, setListVersion] = useState(0);
  const [loaded, setLoaded] = useState<{ id: string; message: Message | null } | null>(null);
  const [detailVersion, setDetailVersion] = useState(0);
  const [marking, setMarking] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const changes = useRef<ReadChange[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const container = useRef<HTMLElement>(null);
  const pendingFocus = useRef<FocusTarget | null>(id ? null : { index: 0 });
  const previousId = useRef(id);
  // What a late answer needs to know about now; `navigate` and `t` change and must not start a load again.
  const here = useRef({ id, page, navigate, t });
  useEffect(() => {
    here.current = { id, page, navigate, t };
  });

  const applyRead = useCallback(
    (messageId: string, read: boolean) => {
      changes.current.push({ id: messageId, read });
      setList((current) =>
        current?.data
          ? { ...current, data: withChanges(current.data, [{ id: messageId, read }]) }
          : current,
      );
      setLoaded((current) =>
        current?.id === messageId && current.message
          ? { id: messageId, message: { ...current.message, read } }
          : current,
      );
      void refreshUnread();
    },
    [refreshUnread],
  );

  /** W5: the message is not there any more. */
  const gone = useCallback(
    (messageId: string) => {
      toast.show(here.current.t('messages.gone'));
      setList((current) =>
        current?.data ? { ...current, data: without(current.data, messageId) } : current,
      );
      if (here.current.id === messageId) {
        void here.current.navigate(listUrl(here.current.page), { replace: true });
      }
      setListVersion((version) => version + 1);
    },
    [toast],
  );

  const markFailed = useCallback(() => {
    toast.show(here.current.t('messages.markFailed'), { persistent: true });
  }, [toast]);

  // The page of the list and the unread number, when the page changes and after a deletion.
  useEffect(() => {
    let stale = false;
    const since = changes.current.length;
    void refreshUnread();
    void api.list(page).then((result) => {
      if (stale || result.kind === 'unauthenticated') {
        return;
      }
      if (result.kind !== 'ok') {
        setList({ page, data: null });
        return;
      }
      const data = withChanges(result.data, changes.current.slice(since));
      if (data.items.length === 0 && page > 1) {
        // Past the last page: go to the last one (BR2.2, BR4.2).
        const last = Math.max(1, Math.ceil(Number(data.total) / Number(data.pageSize)));
        if (last < page) {
          const open = here.current.id;
          void here.current.navigate(open ? detailUrl(open, last) : listUrl(last), {
            replace: true,
          });
          return;
        }
      }
      setList({ page, data });
    });
    return () => {
      stale = true;
    };
  }, [api, page, listVersion, refreshUnread]);

  // The open message. `location.key` is new each time a message is chosen, so the same one counts again.
  useEffect(() => {
    if (!id) {
      return undefined;
    }
    let stale = false;
    void api.get(id).then(async (result) => {
      if (stale || result.kind === 'unauthenticated') {
        return;
      }
      if (result.kind === 'not-found') {
        gone(id);
        return;
      }
      if (result.kind === 'failed') {
        setLoaded({ id, message: null });
        return;
      }
      const message = result.data;
      setLoaded({ id, message });
      if (message.read) {
        return;
      }
      setMarking(id);
      const marked = await api.mark(id, true);
      setMarking((current) => (current === id ? null : current));
      if (marked.kind === 'ok') {
        applyRead(id, true);
      } else if (marked.kind === 'not-found') {
        gone(id);
      } else if (marked.kind === 'failed') {
        markFailed();
      }
    });
    return () => {
      stale = true;
    };
  }, [api, id, location.key, detailVersion, gone, applyRead, markFailed]);

  // Back from a message to the list: the focus goes to its row.
  useEffect(() => {
    const previous = previousId.current;
    previousId.current = id;
    if (previous && !id && !pendingFocus.current) {
      pendingFocus.current = { id: previous };
    }
  }, [id]);

  const data = list?.page === page ? list.data : null;
  const listStatus = list?.page !== page ? 'loading' : list.data ? 'ready' : 'error';
  const listShown = wide || !id;

  useEffect(() => {
    const target = pendingFocus.current;
    if (!target || !data || !listShown) {
      return;
    }
    const rows = [...(container.current?.querySelectorAll<HTMLElement>('[data-message-id]') ?? [])];
    if (rows.length === 0) {
      if (Number(data.total) === 0) {
        heading.current?.focus();
        pendingFocus.current = null;
      }
      return;
    }
    const row =
      'id' in target
        ? rows.find((item) => item.dataset.messageId === target.id)
        : rows[Math.min(target.index, rows.length - 1)];
    row?.focus();
    pendingFocus.current = null;
  }, [data, listShown, id]);

  function select(messageId: string) {
    void navigate(detailUrl(messageId, page), {
      // From the list a new step of the history, so that Back returns to it; between messages the same step.
      replace: Boolean(id),
      state: id ? location.state : { fromList: true },
    });
  }

  function back() {
    if ((location.state as { fromList?: boolean } | null)?.fromList) {
      void navigate(-1);
    } else {
      void navigate(listUrl(page), { replace: true });
    }
  }

  function changePage(next: number) {
    pendingFocus.current = { index: 0 };
    void navigate(listUrl(next));
  }

  async function toggleRead(message: Message) {
    const read = !message.read;
    setMarking(message.id);
    const result = await api.mark(message.id, read);
    setMarking((current) => (current === message.id ? null : current));
    if (result.kind === 'ok') {
      applyRead(message.id, read);
    } else if (result.kind === 'not-found') {
      gone(message.id);
    } else if (result.kind === 'failed') {
      markFailed();
    }
  }

  function cancelDelete() {
    setConfirming(null);
    // The row of the message (BR7.3); below 1024 px the list is not there, so the button that asked.
    const root = container.current;
    const target =
      root?.querySelector<HTMLElement>(`[data-message-id="${confirming}"]`) ??
      root?.querySelector<HTMLElement>('[data-testid="delete-message"]');
    // After the dialog is closed: while it is modal nothing outside it takes the focus.
    window.setTimeout(() => target?.focus(), 0);
  }

  async function confirmDelete(messageId: string) {
    setDeleting(true);
    const index = data?.items.findIndex((item) => item.id === messageId) ?? -1;
    const result = await api.remove(messageId);
    setDeleting(false);
    if (result.kind === 'failed') {
      cancelDelete();
      toast.show(t('messages.deleteFailed'), { persistent: true });
      return;
    }
    setConfirming(null);
    // The row that takes the place of the deleted one gets the focus (BR7.3).
    if (result.kind === 'not-found') {
      pendingFocus.current = { index: Math.max(index, 0) };
      gone(messageId);
    } else if (result.kind === 'ok') {
      toast.show(here.current.t('messages.deleted'));
      pendingFocus.current = { index: Math.max(index, 0) };
      setList((current) =>
        current?.data ? { ...current, data: without(current.data, messageId) } : current,
      );
      if (here.current.id === messageId) {
        void here.current.navigate(listUrl(here.current.page), { replace: true });
      }
      setListVersion((version) => version + 1);
    }
  }

  const detail: DetailState =
    loaded?.id !== id || !loaded
      ? { status: 'loading' }
      : loaded.message
        ? { status: 'ready', message: loaded.message }
        : { status: 'error' };

  return (
    <section ref={container} className="flex min-w-0 flex-col gap-4" data-testid="messages-screen">
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold">
        {t('messages.title')}
      </h1>
      <div className={wide ? 'grid grid-cols-[minmax(0,20rem)_minmax(0,1fr)] gap-4' : 'min-w-0'}>
        {listShown && (
          <div className="min-w-0">
            {listStatus === 'loading' && (
              <div aria-busy="true" className="flex flex-col gap-2" data-testid="list-loading">
                <p role="status" className="sr-only">
                  {t('common.loading')}
                </p>
                <div className="h-16 animate-pulse rounded-md bg-muted" />
                <div className="h-16 animate-pulse rounded-md bg-muted" />
                <div className="h-16 animate-pulse rounded-md bg-muted" />
              </div>
            )}
            {listStatus === 'error' && (
              <div className="flex flex-col items-start gap-2" data-testid="list-error">
                <p role="alert">{t('messages.loadFailed')}</p>
                <Button
                  className="min-h-11"
                  data-testid="list-retry"
                  onClick={() => {
                    setList(null);
                    setListVersion((version) => version + 1);
                  }}
                >
                  {t('common.retry')}
                </Button>
              </div>
            )}
            {data &&
              (Number(data.total) === 0 ? (
                <p data-testid="inbox-empty">{t('messages.empty')}</p>
              ) : (
                <MessageList data={data} selectedId={id} onSelect={select} onPage={changePage} />
              ))}
          </div>
        )}
        {id ? (
          <MessageDetail
            key={id}
            detail={detail}
            busy={marking === id}
            onBack={wide ? undefined : back}
            onRetry={() => {
              setLoaded(null);
              setDetailVersion((version) => version + 1);
            }}
            onToggleRead={(message) => void toggleRead(message)}
            onDelete={() => setConfirming(id)}
          />
        ) : (
          wide && (
            <p className="text-muted-foreground" data-testid="detail-choose">
              {t('messages.choose')}
            </p>
          )
        )}
      </div>
      <p className="text-sm text-muted-foreground" data-testid="retention-note">
        {t('messages.retention')}
      </p>
      {confirming && confirming === id && detail.status === 'ready' && (
        <DeleteMessageDialog
          name={detail.message.name}
          deleting={deleting}
          onConfirm={() => void confirmDelete(confirming)}
          onCancel={cancelDelete}
        />
      )}
    </section>
  );
}
