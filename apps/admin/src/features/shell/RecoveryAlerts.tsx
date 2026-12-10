import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import { readRecoveryDismissal, writeRecoveryDismissal } from '@/lib/browserStorage';
import type { SessionInfo } from '@/features/auth/authApi';

/** Recovery codes that still work when the warning starts (BR28.1). */
export const RECOVERY_WARNING_AT = 2;

/**
 * The warning that only a few recovery codes are left (BR28.1): on every page, not closable, with one sentence
 * on how to get new codes. It is hidden while the number is not known and when two-step verification is off.
 */
export function RecoveryWarning({ session }: { session: SessionInfo | null }) {
  const { t } = useI18n();
  if (
    !session ||
    !session.twoFactorEnabled ||
    session.recoveryCodesRemaining > RECOVERY_WARNING_AT
  ) {
    return null;
  }
  const count = session.recoveryCodesRemaining;
  return (
    <div
      role="status"
      className="border-b border-danger bg-muted px-6 py-3 text-sm text-foreground"
      data-testid="recovery-warning"
    >
      <p className="font-medium">
        {count === 0
          ? t('recovery.warning.none')
          : t('recovery.warning.some', { count: String(count) })}
      </p>
      <p className="text-muted-foreground">{t('recovery.warning.guide')}</p>
    </div>
  );
}

/**
 * The reminder "N recovery codes left" of the home page (BR28.2): only when this session was opened with a recovery
 * code. Closing it stores the `expiresAt` of the session in `sessionStorage`; a flag of another session does not match
 * and is ignored, so a new session starts with the reminder open (BR28.3, BR28.4). It does not close the warning.
 */
export function RecoveryReminder({ session }: { session: SessionInfo }) {
  const { t } = useI18n();
  const [dismissed, setDismissed] = useState<boolean>(
    () => readRecoveryDismissal() === session.expiresAt,
  );
  if (!session.usedRecoveryCodeThisSession || dismissed) {
    return null;
  }

  function dismiss() {
    writeRecoveryDismissal(session.expiresAt);
    setDismissed(true);
  }

  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-4 py-3 text-sm text-card-foreground"
      data-testid="recovery-reminder"
    >
      <span>{t('recovery.reminder', { count: String(session.recoveryCodesRemaining) })}</span>
      <Button variant="ghost" data-testid="recovery-reminder-dismiss" onClick={dismiss}>
        {t('recovery.reminder.dismiss')}
      </Button>
    </div>
  );
}
