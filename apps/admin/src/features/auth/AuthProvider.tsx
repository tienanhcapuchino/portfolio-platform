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
import type {
  AuthApi,
  CodeKind,
  LoginNext,
  LoginResult,
  SessionInfo,
  SessionResult,
  SetupKey,
  StepResult,
} from './authApi';

export type AuthState =
  /** The first answer of the API is not in yet. */
  | { status: 'checking' }
  /**
   * `expired` is true when a ticket ran out in the second step or the setup (BR18.5). `lockedUntil` (epoch
   * milliseconds, from the browser clock plus `Retry-After`) is set after a 423: L1 shows the lock notice (L3, BR24.1).
   */
  | { status: 'anonymous'; signedOut: boolean; expired?: boolean; lockedUntil?: number }
  /**
   * The password was right and the second step (`verify`) or the setup (`setup`) is next. It lives only
   * in memory: a reload has no ticket in the page and goes back to L1 (BR18.1, BR18.5).
   */
  | { status: 'pending'; next: LoginNext }
  /** `session` is null while the details load, or when they failed to load (`loadFailed`): the shell still works (BR6.3). */
  | { status: 'authenticated'; session: SessionInfo | null; loadFailed: boolean }
  | { status: 'not-enabled' }
  | { status: 'unreachable' };

export interface Auth {
  state: AuthState;
  login: (email: string, password: string) => Promise<LoginResult>;
  /** The second step. On success the shell opens; a `expired` answer sends the owner back to L1. */
  verify: (kind: CodeKind, code: string) => Promise<StepResult>;
  setupStart: () => Promise<StepResult<{ key: SetupKey }>>;
  setupConfirm: (code: string) => Promise<StepResult<{ recoveryCodes: string[] }>>;
  setupComplete: () => Promise<StepResult>;
  /** "Back" from L2 or E1: ends the ticket on the server too, then shows L1 (BR11.5). */
  cancelPending: () => Promise<void>;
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

  /** A step that opened a session: the shell opens at once and the details load behind it (W2 step 8, BR6.3). */
  const openShell = useCallback(async () => {
    setState({ status: 'authenticated', session: null, loadFailed: false });
    await loadSession(true);
  }, [loadSession]);

  /** The ticket is gone: L1 with the notice, and the password has to be typed again (BR18.5). */
  const ticketExpired = useCallback(() => {
    if (mounted.current) {
      setState({ status: 'anonymous', signedOut: false, expired: true });
    }
  }, []);

  /** A 423: L1 in its locked state, with no ticket and no code in the page (BR24.1, BR24.2). */
  const locked = useCallback((retryAfterSeconds: number) => {
    if (mounted.current) {
      setState({
        status: 'anonymous',
        signedOut: false,
        lockedUntil: Date.now() + retryAfterSeconds * 1000,
      });
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await api.login(email, password);
      if (result.kind === 'ok') {
        setState({ status: 'pending', next: result.next });
      } else if (result.kind === 'locked') {
        locked(result.retryAfterSeconds);
      }
      return result;
    },
    [api, locked],
  );

  const verify = useCallback(
    async (kind: CodeKind, code: string) => {
      const result = await api.verify(kind, code);
      if (result.kind === 'ok') {
        await openShell();
      } else if (result.kind === 'expired') {
        ticketExpired();
      } else if (result.kind === 'locked') {
        locked(result.retryAfterSeconds);
      }
      return result;
    },
    [api, openShell, ticketExpired, locked],
  );

  const setupStart = useCallback(async () => {
    const result = await api.setupStart();
    if (result.kind === 'expired') {
      ticketExpired();
    } else if (result.kind === 'locked') {
      locked(result.retryAfterSeconds);
    }
    return result;
  }, [api, ticketExpired, locked]);

  const setupConfirm = useCallback(
    async (code: string) => {
      const result = await api.setupConfirm(code);
      if (result.kind === 'expired') {
        ticketExpired();
      } else if (result.kind === 'locked') {
        locked(result.retryAfterSeconds);
      }
      return result;
    },
    [api, ticketExpired, locked],
  );

  const setupComplete = useCallback(async () => {
    const result = await api.setupComplete();
    if (result.kind === 'ok') {
      await openShell();
    } else if (result.kind === 'expired') {
      ticketExpired();
    } else if (result.kind === 'locked') {
      locked(result.retryAfterSeconds);
    }
    return result;
  }, [api, openShell, ticketExpired, locked]);

  const cancelPending = useCallback(async () => {
    // L1 shows whatever the server answers: the ticket expires by itself if the call fails.
    await api.logout();
    if (mounted.current) {
      setState({ status: 'anonymous', signedOut: false });
    }
  }, [api]);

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
    () => ({
      state,
      login,
      verify,
      setupStart,
      setupConfirm,
      setupComplete,
      cancelPending,
      logout,
      retry,
    }),
    [state, login, verify, setupStart, setupConfirm, setupComplete, cancelPending, logout, retry],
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
