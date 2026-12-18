import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoginBrand, LoginCopyright } from '@/features/branding/BrandMarks';
import { LanguageSwitch } from '@/features/shell/LanguageSwitch';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from './AuthProvider';
import { LockedNotice, RateLimitAlert } from './LockedPage';
import { SetupTwoFactorPage } from './SetupTwoFactorPage';
import { TurnstileWidget } from './TurnstileWidget';
import { TwoFactorPage } from './TwoFactorPage';

type Failure =
  | { kind: 'rejected'; code: string }
  | { kind: 'rate-limited'; seconds: number }
  | { kind: 'network' }
  | null;

/**
 * What `/login` shows: L1, or after a right password the second step (L2) or the setup (E1). L1 is a
 * separate component so that it unmounts for them: the password it held is gone and has to be typed
 * again if the ticket ends (BR18.1, BR18.5).
 */
export function LoginPage() {
  const { state } = useAuth();
  if (state.status === 'pending') {
    return state.next === 'verify' ? <TwoFactorPage /> : <SetupTwoFactorPage />;
  }
  return <LoginForm />;
}

/**
 * L1: email and password. The password lives only in this component's state: it is never put in
 * storage, a URL or the log (BR5.3).
 */
function LoginForm() {
  const { state, login, turnstileSiteKey } = useAuth();
  const { t, errorText } = useI18n();
  const botCheck = turnstileSiteKey !== '';
  // The token of the bot check lives in this ref only, for the one call that sends it (NFR1.37).
  const turnstileToken = useRef<string | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [widgetKey, setWidgetKey] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);
  const [failure, setFailure] = useState<Failure>(null);
  const [submitting, setSubmitting] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  if (state.status === 'authenticated') {
    // After a login the visitor always lands on the home page (BR6.1).
    return <Navigate to="/" replace />;
  }

  function onToken(token: string | null) {
    turnstileToken.current = token;
    setHasToken(token !== null);
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (submitting || (botCheck && turnstileToken.current === null)) {
      return;
    }

    // Empty fields stop here, with the focus on the first one that is empty (BR5.1).
    const missingEmail = email.trim() === '';
    const missingPassword = password === '';
    setEmailError(missingEmail);
    setPasswordError(missingPassword);
    if (missingEmail || missingPassword) {
      (missingEmail ? emailRef : passwordRef).current?.focus();
      return;
    }

    setFailure(null);
    setSubmitting(true);
    const result = await login(email.trim(), password, turnstileToken.current ?? '');
    setSubmitting(false);

    if (result.kind !== 'ok' && botCheck) {
      // A token works once, whatever the answer was: ask for a new one (BR32.4).
      onToken(null);
      setWidgetKey((key) => key + 1);
    }

    if (result.kind === 'turnstile-failed') {
      setFailure({ kind: 'rejected', code: 'turnstile_failed' });
    } else if (result.kind === 'rejected') {
      setFailure(result);
      if (result.code === 'invalid_credentials') {
        // The email stays, the password goes, and the focus is where the owner types next (BR5.3).
        setPassword('');
        passwordRef.current?.focus();
      }
    } else if (result.kind === 'rate-limited') {
      setFailure({ kind: 'rate-limited', seconds: result.retryAfterSeconds });
    } else if (result.kind === 'locked') {
      // L3 is shown by the auth state; the password is not kept (BR24.1).
      setPassword('');
    } else if (result.kind === 'unreachable') {
      // No automatic retry: the owner decides (BR5.2).
      setFailure({ kind: 'network' });
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <div className="self-end">
        <LanguageSwitch />
      </div>
      {/* The logo of the owner, or nothing until the public look arrives: sign-in never waits for it (BR27.2). */}
      <LoginBrand />
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 text-card-foreground"
        data-testid="login-form"
        aria-busy={submitting}
      >
        <h1 className="text-xl font-semibold">{t('login.title')}</h1>

        {state.status === 'anonymous' && state.expired && (
          <p role="alert" className="text-sm text-danger" data-testid="login-expired">
            {t('login.expired')}
          </p>
        )}

        {state.status === 'anonymous' && state.lockedUntil !== undefined && (
          <LockedNotice until={state.lockedUntil} />
        )}

        <div className="flex flex-col gap-1">
          <Label htmlFor="login-email">{t('login.email')}</Label>
          <Input
            id="login-email"
            ref={emailRef}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={emailError}
            aria-describedby={emailError ? 'login-email-error' : undefined}
            data-testid="login-email"
          />
          <p
            id="login-email-error"
            role="alert"
            className="text-sm text-danger"
            data-testid="login-email-error"
            hidden={!emailError}
          >
            {emailError ? t('login.emailRequired') : ''}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="login-password">{t('login.password')}</Label>
          <Input
            id="login-password"
            ref={passwordRef}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={passwordError}
            aria-describedby={passwordError ? 'login-password-error' : undefined}
            data-testid="login-password"
          />
          <p
            id="login-password-error"
            role="alert"
            className="text-sm text-danger"
            data-testid="login-password-error"
            hidden={!passwordError}
          >
            {passwordError ? t('login.passwordRequired') : ''}
          </p>
        </div>

        <div aria-live="polite" data-testid="login-feedback">
          {failure?.kind === 'rejected' && (
            <p className="text-sm text-danger" data-testid="login-error">
              {errorText(failure.code)}
            </p>
          )}
          {failure?.kind === 'rate-limited' && (
            <RateLimitAlert seconds={failure.seconds} testId="login-rate-limited" />
          )}
          {failure?.kind === 'network' && (
            <div className="flex flex-col gap-2" data-testid="login-network-error">
              <p className="text-sm text-danger">{t('login.networkError')}</p>
              <Button variant="ghost" data-testid="login-retry" onClick={() => void submit()}>
                {t('common.retry')}
              </Button>
            </div>
          )}
        </div>

        {botCheck && (
          <TurnstileWidget siteKey={turnstileSiteKey} resetKey={widgetKey} onToken={onToken} />
        )}

        <Button
          type="submit"
          disabled={submitting || (botCheck && !hasToken)}
          data-testid="login-submit"
        >
          {submitting ? t('login.submitting') : t('login.submit')}
        </Button>
      </form>
      <LoginCopyright />
    </main>
  );
}
