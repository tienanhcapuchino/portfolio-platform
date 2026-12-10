import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useI18n } from '@/i18n/I18nProvider';
import { RecoveryReminder } from './RecoveryAlerts';
import { SecuritySummary } from './SecuritySummary';

/**
 * The home page (H1): a wait with `aria-busy`, an error with Try again, or the greeting (the one `h1`), the
 * recovery reminder and the security status (BR27.1, BR27.2, BR28.2). The warning for few codes is in the frame.
 */
export function HomePage() {
  const { state, retry } = useAuth();
  const { t } = useI18n();

  if (state.status !== 'authenticated') {
    return null;
  }

  if (state.loadFailed) {
    return (
      <section className="flex flex-col gap-3" data-testid="home-load-failed">
        <h1 className="sr-only">{t('app.name')}</h1>
        <p role="alert">{t('shell.loadFailed')}</p>
        <Button className="self-start" data-testid="home-retry" onClick={() => void retry()}>
          {t('common.retry')}
        </Button>
      </section>
    );
  }

  if (!state.session) {
    return (
      <section data-testid="home-loading" aria-busy="true">
        <h1 role="status" className="animate-pulse text-2xl font-semibold text-muted-foreground">
          {t('shell.greetingLoading')}
        </h1>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold" data-testid="home-greeting">
        {t('shell.greeting', { email: state.session.email })}
      </h1>
      <RecoveryReminder key={state.session.expiresAt} session={state.session} />
      <SecuritySummary session={state.session} />
    </section>
  );
}
