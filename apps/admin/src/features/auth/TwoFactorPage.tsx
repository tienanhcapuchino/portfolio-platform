import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import { AuthCard } from './AuthCard';
import { useAuth } from './AuthProvider';
import { RateLimitAlert } from './LockedPage';
import type { CodeKind } from './authApi';

type Failure =
  | { kind: 'rejected'; code: string }
  | { kind: 'rate-limited'; seconds: number }
  | { kind: 'network' }
  | null;

/**
 * L2: the second step, an app code or a recovery code (BR18.2, BR18.3). The code lives only in this
 * component's state. A code the API does not accept gets one message whatever the reason; an ended
 * ticket is handled by the auth state, which shows L1 with a notice (BR18.5).
 */
export function TwoFactorPage() {
  const { verify, cancelPending } = useAuth();
  const { t, errorText } = useI18n();
  const [mode, setMode] = useState<CodeKind>('totp');
  const [code, setCode] = useState('');
  const [missing, setMissing] = useState(false);
  const [failure, setFailure] = useState<Failure>(null);
  const [submitting, setSubmitting] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // The field takes the focus when the screen opens and whenever the mode changes (BR18.2).
  useEffect(() => {
    inputRef.current?.focus();
  }, [mode]);

  function switchMode() {
    const next: CodeKind = mode === 'totp' ? 'recovery' : 'totp';
    setMode(next);
    setCode('');
    setMissing(false);
    setFailure(null);
    setAnnouncement(next === 'totp' ? t('twoFactor.modeApp') : t('twoFactor.modeRecovery'));
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (submitting) {
      return;
    }

    if (code.trim() === '') {
      setMissing(true);
      inputRef.current?.focus();
      return;
    }

    setMissing(false);
    setFailure(null);
    setSubmitting(true);
    const result = await verify(mode, code.trim());
    setSubmitting(false);

    if (result.kind === 'invalid_code') {
      // One message for every reason; the field is emptied and keeps the focus (BR18.3).
      setFailure({ kind: 'rejected', code: 'invalid_code' });
      setCode('');
      inputRef.current?.focus();
    } else if (result.kind === 'rejected') {
      setFailure({ kind: 'rejected', code: result.code });
    } else if (result.kind === 'rate-limited') {
      // The step and the ticket stay; the owner sends again later (BR24.3).
      setFailure({ kind: 'rate-limited', seconds: result.retryAfterSeconds });
    } else if (result.kind === 'unreachable') {
      // No automatic retry: the owner decides (BR18.2).
      setFailure({ kind: 'network' });
    }
  }

  const label = mode === 'totp' ? t('twoFactor.totp.label') : t('twoFactor.recovery.label');
  const hint = mode === 'totp' ? t('twoFactor.totp.hint') : t('twoFactor.recovery.hint');

  return (
    <AuthCard title={t('twoFactor.title')} testId="two-factor-card">
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        className="flex flex-col gap-4"
        data-testid="two-factor-form"
        aria-busy={submitting}
      >
        <div className="flex flex-col gap-1">
          <Label htmlFor="two-factor-code">{label}</Label>
          <Input
            id="two-factor-code"
            ref={inputRef}
            type="text"
            inputMode={mode === 'totp' ? 'numeric' : 'text'}
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            aria-invalid={missing || failure?.kind === 'rejected'}
            aria-describedby="two-factor-hint two-factor-error"
            data-testid="two-factor-code"
          />
          <p id="two-factor-hint" className="text-sm text-muted-foreground">
            {hint}
          </p>
          <p
            id="two-factor-error"
            role="alert"
            className="text-sm text-danger"
            data-testid="two-factor-code-error"
            hidden={!missing}
          >
            {missing ? t('twoFactor.codeRequired') : ''}
          </p>
        </div>

        <div aria-live="polite" data-testid="two-factor-feedback">
          {failure?.kind === 'rejected' && (
            <p className="text-sm text-danger" data-testid="two-factor-error">
              {errorText(failure.code)}
            </p>
          )}
          {failure?.kind === 'rate-limited' && (
            <RateLimitAlert seconds={failure.seconds} testId="two-factor-rate-limited" />
          )}
          {failure?.kind === 'network' && (
            <div className="flex flex-col gap-2" data-testid="two-factor-network-error">
              <p className="text-sm text-danger">{t('login.networkError')}</p>
              <Button variant="ghost" data-testid="two-factor-retry" onClick={() => void submit()}>
                {t('common.retry')}
              </Button>
            </div>
          )}
        </div>

        <Button type="submit" disabled={submitting} data-testid="two-factor-submit">
          {submitting ? t('twoFactor.submitting') : t('twoFactor.submit')}
        </Button>
      </form>

      <p role="status" className="sr-only" data-testid="two-factor-announcement">
        {announcement}
      </p>

      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => void cancelPending()} data-testid="two-factor-back">
          {t('twoFactor.back')}
        </Button>
        <Button variant="ghost" onClick={switchMode} data-testid="two-factor-switch">
          {mode === 'totp' ? t('twoFactor.useRecovery') : t('twoFactor.useApp')}
        </Button>
      </div>
    </AuthCard>
  );
}
