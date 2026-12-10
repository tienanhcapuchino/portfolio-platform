import { useI18n } from '@/i18n/I18nProvider';

/** The unlock time as HH:mm in the time zone of the browser (BR24.1). */
export function formatUnlockTime(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/**
 * L3: the locked state of L1 (BR24.1). A notice with the time the lock ends, computed in the browser from the
 * `Retry-After` of the answer. It is a live region, so a screen reader reads it when it appears. It holds no
 * email, count or code. The login form stays on the page and can be sent again (every try is a 423 until then).
 */
export function LockedNotice({ until }: { until: number }) {
  const { t } = useI18n();
  return (
    <p
      role="alert"
      aria-live="assertive"
      className="text-sm text-danger"
      data-testid="login-locked"
    >
      {t('login.locked', { time: formatUnlockTime(until) })}
    </p>
  );
}

/** The Alert of a 429: the screen stays at the step and the owner can send again later (BR24.3). */
export function RateLimitAlert({ seconds, testId }: { seconds: number; testId: string }) {
  const { t } = useI18n();
  return (
    <p role="alert" className="text-sm text-danger" data-testid={testId}>
      {t('rateLimit.alert', { seconds: String(seconds) })}
    </p>
  );
}
