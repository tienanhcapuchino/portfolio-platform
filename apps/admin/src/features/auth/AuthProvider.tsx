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
import type { RuntimeConfig } from '@/lib/config';
import { createAuthApi } from './authApi';
import type { AuthApi, LoginResult, SessionInfo, SessionResult } from './authApi';

export type AuthState =
  /** The first answer of the API is not in yet. */
  | { status: 'checking' }
  | { status: 'anonymous'; signedOut: boolean }
  /** `session` is null while the details load, or when they failed to load (`loadFailed`): the shell still works (BR6.3). */
  | { status: 'authenticated'; session: SessionInfo | null; loadFailed: boolean }
  | { status: 'not-enabled' }
  | { status: 'unreachable' };

export interface Auth {
  state: AuthState;
  login: (email: string, password: string) => Promise<LoginResult>;
  /** True when the server ended the session; the state is then anonymous (BR3.4, BR6.2). */
  logout: () => Promise<boolean>;
  /** Asks the API for the session again. From a full screen error it starts over; in the shell it keeps the shell. */
  retry: () => Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

/**
 * Turns the answer of GET session into a state. `keepShell` is true once a login has happened in
 * this page: a failure that is not a 401 then leaves the shell up with a retry (BR6.3) instead of
 * the full screen error of a first load (BR6.5).
 */
function stateFor(result: SessionResult, keepShell: boolean): AuthState {
  switch (result.kind) {
    case 'ok':
      return { status: 'authenticated', session: result.session, loadFailed: false };
    case 'unauthenticated':
      return { status: 'anonymous', signedOut: false };
    case 'not-enabled':
      return { status: 'not-enabled' };
    default:
      return keepShell
        ? { status: 'authenticated', session: null, loadFailed: true }
        : { status: 'unreachable' };
  }
}

export function AuthProvider({
  config,
  api: provided,
  children,
}: {
  config: RuntimeConfig;
  /** For tests that need their own calls; the application uses the real ones. */
  api?: AuthApi;
  children: ReactNode;
}) {
  const api = useMemo(() => provided ?? createAuthApi(config), [provided, config]);
  const [state, setState] = useState<AuthState>({ status: 'checking' });
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    void api.getSession().then((result) => {
      if (mounted.current) {
        setState(stateFor(result, false));
      }
    });
    return () => {
      mounted.current = false;
    };
  }, [api]);

  const loadSession = useCallback(
    async (keepShell: boolean) => {
      const result = await api.getSession();
      if (mounted.current) {
        setState(stateFor(result, keepShell));
      }
    },
    [api],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await api.login(email, password);
      if (result.kind === 'ok') {
        // The shell opens at once; the account details load behind it (W2 step 8, BR6.3).
        setState({ status: 'authenticated', session: null, loadFailed: false });
        await loadSession(true);
      }
      return result;
    },
    [api, loadSession],
  );

  const logout = useCallback(async () => {
    const result = await api.logout();
    if (result.kind === 'ok' && mounted.current) {
      setState({ status: 'anonymous', signedOut: true });
    }
    return result.kind === 'ok';
  }, [api]);

  const retry = useCallback(async () => {
    const inShell = state.status === 'authenticated';
    setState(
      inShell
        ? { status: 'authenticated', session: null, loadFailed: false }
        : { status: 'checking' },
    );
    await loadSession(inShell);
  }, [loadSession, state.status]);

  const value = useMemo<Auth>(
    () => ({ state, login, logout, retry }),
    [state, login, logout, retry],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth needs an AuthProvider above it.');
  }
  return value;
}
