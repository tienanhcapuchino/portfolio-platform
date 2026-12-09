import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import { LanguageSwitch } from '@/features/shell/LanguageSwitch';
import { useAuth } from './AuthProvider';

function FullScreen({ testId, children }: { testId: string; children: ReactNode }) {
  return (
    <main
      className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-6"
      data-testid={testId}
    >
      <div className="self-end">
        <LanguageSwitch />
      </div>
      {children}
    </main>
  );
}

/**
 * What every page sees before it knows who is looking: a wait, the "login is not enabled" screen
 * (BR6.5) or the "cannot reach the API" screen with a retry (BR5.2, BR6.3). Once a state is
 * settled it renders its children.
 */
export function SessionStatusGate({ children }: { children: ReactNode }) {
  const { state, retry } = useAuth();
  const { t } = useI18n();

  switch (state.status) {
    case 'checking':
      return (
        <FullScreen testId="session-checking">
          <p role="status">{t('common.loading')}</p>
        </FullScreen>
      );
    case 'not-enabled':
      return (
        <FullScreen testId="login-not-enabled">
          <h1 className="text-xl font-semibold">{t('api.notEnabled.title')}</h1>
          <p>{t('api.notEnabled.body')}</p>
        </FullScreen>
      );
    case 'unreachable':
      return (
        <FullScreen testId="api-unreachable">
          <h1 className="text-xl font-semibold">{t('api.unreachable.title')}</h1>
          <p role="alert">{t('api.unreachable.body')}</p>
          <Button data-testid="api-unreachable-retry" onClick={() => void retry()}>
            {t('common.retry')}
          </Button>
        </FullScreen>
      );
    default:
      return <>{children}</>;
  }
}

/** Every route but the login needs a session; without one the visitor goes to the login (BR6.1). */
export function RequireSession({ children }: { children: ReactNode }) {
  const { state } = useAuth();
  return state.status === 'authenticated' ? <>{children}</> : <Navigate to="/login" replace />;
}
