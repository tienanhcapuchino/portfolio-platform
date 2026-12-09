import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useI18n } from '@/i18n/I18nProvider';

/** The minimal home page (H1): a greeting with the account email, a wait and a retry (BR6.2, BR6.3). */
export function HomePage() {
  const { state, retry } = useAuth();
  const { t } = useI18n();

  if (state.status !== 'authenticated') {
    return null;
  }

  if (state.loadFailed) {
    return (
      <section className="flex flex-col gap-3" data-testid="home-load-failed">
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
        <p role="status" className="animate-pulse text-muted-foreground">
          {t('shell.greetingLoading')}
        </p>
      </section>
    );
  }

  return (
    <section>
      <h1 className="text-2xl font-semibold" data-testid="home-greeting">
        {t('shell.greeting', { email: state.session.email })}
      </h1>
    </section>
  );
}
