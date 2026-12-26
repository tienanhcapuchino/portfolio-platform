import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useLayoutEffect,
} from 'react';
import type { ReactNode } from 'react';
import { useToast } from '@/components/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import { clearRecoveryDismissal } from '@/lib/browserStorage';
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
   * `ended` says why a session that was open is over: the owner signed out, or the API said it had expired (BR30.1,
   * BR30.4); a toast tells it, so L1 does not repeat it.
   */
  | {
      status: 'anonymous';
      ended?: 'signedOut' | 'sessionExpired';
      expired?: boolean;
      lockedUntil?: number;
    }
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
  /** The public site key of the bot check; empty means the check is off and L1 draws no widget. */
  turnstileSiteKey: string;
  /** The token of the bot check goes only into this call: it is not kept anywhere (NFR1.37). */
  login: (email: string, password: string, turnstileToken: string) => Promise<LoginResult>;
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
  /**
   * The check when the tab shows again (BR30.2): one `session` call, at most once in 30 seconds, only while signed in.
   * An expired session ends in L1 with a toast; any other answer changes nothing. There is no timer.
   */
  recheck: () => Promise<void>;
  /**
   * For the pages behind the session: take it before a call, and run it when that call answers 401. It ends the
   * session that was open when the call began, with the same toast as `recheck`; a second 401 of that session, or
   * the late 401 of an older session after a new login, does nothing. A 5xx answer must never run it.
   */
  sessionGuard: () => () => void;
}

/** The least time between two checks of the session (BR30.2). */
export const RECHECK_MIN_MS = 30_000;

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
      return { status: 'anonymous' };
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
  clock = Date.now,
  children,
}: {
  config: RuntimeConfig;
  /** For tests that need their own calls; the application uses the real ones. */
  api?: AuthApi;
  /** The time in epoch milliseconds; a test replaces it to move past the 30 seconds between two checks. */
  clock?: () => number;
  children: ReactNode;
}) {
  const api = useMemo(() => provided ?? createAuthApi(config), [provided, config]);
  const toast = useToast();
  const { t } = useI18n();
  const [state, setState] = useState<AuthState>({ status: 'checking' });
  const mounted = useRef(true);
  const stateRef = useRef<AuthState>(state);
  /** Counts every change the owner makes (login, logout, shell opening): a late answer of an older check is dropped. */
  const generation = useRef(0);
  const inFlight = useRef(false);
  const lastCheck = useRef<number | null>(null);
  const say = useRef({ toast, t });

  // Before the screen is painted: whoever sees it (the tab showing again) must not meet the state of the one before.
  useLayoutEffect(() => {
    stateRef.current = state;
    say.current = { toast, t };
  });

  useEffect(() => {
    mounted.current = true;
    void api.getSession().then((result) => {
      if (mounted.current) {
        lastCheck.current = clock();
        setState(stateFor(result, false));
      }
    });
    return () => {
      mounted.current = false;
    };
    // The first check runs once for an api; the clock is only read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  /** A session that was open is over: back to L1 and a toast says why (BR30.1, BR30.4). The reminder flag goes with it (BR28.4). */
  const endSession = useCallback((why: 'signedOut' | 'sessionExpired') => {
    generation.current += 1;
    clearRecoveryDismissal();
    setState({ status: 'anonymous', ended: why });
    say.current.toast.show(
      say.current.t(why === 'signedOut' ? 'toast.signedOut' : 'toast.sessionExpired'),
    );
  }, []);

  const sessionGuard = useCallback(() => {
    const started = generation.current;
    return () => {
      // Ending the session moves the generation on, so only the first of several 401 answers gets through.
      if (mounted.current && started === generation.current) {
        endSession('sessionExpired');
      }
    };
  }, [endSession]);

  const loadSession = useCallback(
    async (keepShell: boolean) => {
      const started = generation.current;
      const result = await api.getSession();
      // A session that ended while the details were loading is not opened, or ended, a second time.
      if (!mounted.current || started !== generation.current) {
        return;
      }
      lastCheck.current = clock();
      if (keepShell && result.kind === 'unauthenticated') {
        endSession('sessionExpired');
        return;
      }
      setState(stateFor(result, keepShell));
    },
    [api, clock, endSession],
  );

  /** A step that opened a session: the shell opens at once and the details load behind it (W2 step 8, BR6.3). */
  const openShell = useCallback(async () => {
    generation.current += 1;
    setState({ status: 'authenticated', session: null, loadFailed: false });
    await loadSession(true);
  }, [loadSession]);

  /** The ticket is gone: L1 with the notice, and the password has to be typed again (BR18.5). */
  const ticketExpired = useCallback(() => {
    if (mounted.current) {
      setState({ status: 'anonymous', expired: true });
    }
  }, []);

  /** A 423: L1 in its locked state, with no ticket and no code in the page (BR24.1, BR24.2). */
  const locked = useCallback((retryAfterSeconds: number) => {
    if (mounted.current) {
      setState({
        status: 'anonymous',
        lockedUntil: Date.now() + retryAfterSeconds * 1000,
      });
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string, turnstileToken: string) => {
      const result = await api.login(email, password, turnstileToken);
      if (result.kind === 'ok') {
        // A new login starts with the reminder not closed (BR28.4).
        generation.current += 1;
        clearRecoveryDismissal();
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
      // The setup ends one login and opens a session: the reminder flag of an older one does not carry over (BR28.4).
      clearRecoveryDismissal();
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
      setState({ status: 'anonymous' });
    }
  }, [api]);

  const logout = useCallback(async () => {
    // From here on an older check must not decide the state (BR30.2).
    generation.current += 1;
    const result = await api.logout();
    if (result.kind === 'ok' && mounted.current) {
      endSession('signedOut');
    }
    return result.kind === 'ok';
  }, [api, endSession]);

  const retry = useCallback(async () => {
    const inShell = state.status === 'authenticated';
    setState(
      inShell
        ? { status: 'authenticated', session: null, loadFailed: false }
        : { status: 'checking' },
    );
    await loadSession(inShell);
  }, [loadSession, state.status]);

  const recheck = useCallback(async () => {
    if (stateRef.current.status !== 'authenticated' || inFlight.current) {
      return;
    }
    const now = clock();
    if (lastCheck.current !== null && now - lastCheck.current < RECHECK_MIN_MS) {
      return;
    }
    lastCheck.current = now;
    inFlight.current = true;
    const started = generation.current;
    let result: SessionResult;
    try {
      result = await api.getSession();
    } finally {
      inFlight.current = false;
    }
    if (!mounted.current || started !== generation.current) {
      return;
    }
    if (result.kind === 'unauthenticated') {
      endSession('sessionExpired');
    } else if (result.kind === 'ok') {
      setState((current) =>
        current.status === 'authenticated'
          ? { status: 'authenticated', session: result.session, loadFailed: false }
          : current,
      );
    }
    // Any other answer (a network error, 5xx, the login being off) changes nothing on the screen (BR30.2).
  }, [api, clock, endSession]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void recheck();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [recheck]);

  const value = useMemo<Auth>(
    () => ({
      state,
      turnstileSiteKey: config.turnstileSiteKey,
      login,
      verify,
      setupStart,
      setupConfirm,
      setupComplete,
      cancelPending,
      logout,
      retry,
      recheck,
      sessionGuard,
    }),
    [
      state,
      config.turnstileSiteKey,
      login,
      verify,
      setupStart,
      setupConfirm,
      setupComplete,
      cancelPending,
      logout,
      retry,
      recheck,
      sessionGuard,
    ],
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
