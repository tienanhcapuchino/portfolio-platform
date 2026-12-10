import { useI18n } from '@/i18n/I18nProvider';
import type { SessionInfo } from '@/features/auth/authApi';

/** The security status block of the home page: two-step verification and the recovery codes left (BR27.1). */
export function SecuritySummary({ session }: { session: SessionInfo }) {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby="security-title"
      className="rounded-lg border border-border bg-card p-4 text-card-foreground"
      data-testid="security-summary"
    >
      <h2 id="security-title" className="mb-3 text-lg font-semibold">
        {t('security.title')}
      </h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted-foreground">{t('security.twoFactor')}</dt>
        <dd data-testid="security-two-factor">
          {session.twoFactorEnabled ? t('security.twoFactorOn') : t('security.twoFactorOff')}
        </dd>
        <dt className="text-muted-foreground">{t('security.recoveryRemaining')}</dt>
        <dd data-testid="security-recovery-remaining">{session.recoveryCodesRemaining}</dd>
      </dl>
    </section>
  );
}
