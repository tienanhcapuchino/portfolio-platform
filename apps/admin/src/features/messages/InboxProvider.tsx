import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import type { RuntimeConfig } from '@/lib/config';
import { createMessagesApi } from './messagesApi';
import type { ApiResult, MessagesApi } from './messagesApi';

export interface Inbox {
  /** The calls of the inbox; a 401 of any of them ends the session. */
  api: MessagesApi;
  /** The unread messages, shared by the sidebar and the menu button; null until it was once known (BR7.1). */
  unread: number | null;
  /** Asks again; a failure keeps the number there was and says nothing. */
  refreshUnread: () => Promise<void>;
}

const InboxContext = createContext<Inbox | null>(null);

/** The one place of the unread number and the calls of the inbox, around the admin frame. */
export function InboxProvider({
  config,
  children,
}: {
  config: RuntimeConfig;
  children: ReactNode;
}) {
  const { sessionGuard } = useAuth();
  const [unread, setUnread] = useState<number | null>(null);
  const latest = useRef(0);

  const api = useMemo<MessagesApi>(() => {
    const calls = createMessagesApi(config);
    async function guarded<T>(run: () => Promise<ApiResult<T>>): Promise<ApiResult<T>> {
      const ended = sessionGuard();
      const result = await run();
      if (result.kind === 'unauthenticated') {
        ended();
      }
      return result;
    }
    return {
      list: (page) => guarded(() => calls.list(page)),
      unreadCount: () => guarded(() => calls.unreadCount()),
      get: (id) => guarded(() => calls.get(id)),
      mark: (id, read) => guarded(() => calls.mark(id, read)),
      remove: (id) => guarded(() => calls.remove(id)),
    };
  }, [config, sessionGuard]);

  const refreshUnread = useCallback(async () => {
    latest.current += 1;
    const mine = latest.current;
    const result = await api.unreadCount();
    if (mine === latest.current && result.kind === 'ok') {
      setUnread(Number(result.data.count));
    }
  }, [api]);

  // Once when the frame opens (BR7.1); there is no timer.
  useEffect(() => {
    void refreshUnread();
  }, [refreshUnread]);

  const value = useMemo<Inbox>(
    () => ({ api, unread, refreshUnread }),
    [api, unread, refreshUnread],
  );
  return <InboxContext.Provider value={value}>{children}</InboxContext.Provider>;
}

export function useInbox(): Inbox {
  const value = useContext(InboxContext);
  if (!value) {
    throw new Error('useInbox needs an InboxProvider above it.');
  }
  return value;
}
