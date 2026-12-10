import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import { AuthCard } from './AuthCard';
import { useAuth } from './AuthProvider';
import { RateLimitAlert } from './LockedPage';
import type { SetupKey } from './authApi';

// The QR library is fetched only when this screen needs it (NFR: the admin bundle budget).
const QrCode = lazy(() => import('./QrCode'));

type Stage = 'loading' | 'failed' | 'key' | 'confirm' | 'codes';
type Failure =
  | { kind: 'rejected'; code: string }
  | { kind: 'rate-limited'; seconds: number }
  | { kind: 'network' }
  | null;

const DOWNLOAD_NAME = 'portfolio-admin-recovery-codes.txt';

/** A QR code that cannot be drawn (a chunk that did not load, a value too long) leaves the typed key as the way in. */
class QrBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * E1: first time setup of two factor in three steps (BR18.4 to BR18.6): the key (QR code and typed key),
 * a confirming code, then the ten recovery codes, shown once. Nothing is stored until "Finish", which
 * needs the tick that the codes were saved. The key and the codes live only in this component's state.
 */
function Feedback({
  message,
  rateLimitSeconds,
  network,
  networkText,
  retryText,
  onRetry,
}: {
  message: string | null;
  rateLimitSeconds: number | null;
  network: boolean;
  networkText: string;
  retryText: string;
  onRetry: () => void;
}) {
  return (
    <div aria-live="polite" data-testid="setup-feedback">
      {message && (
        <p className="text-sm text-danger" data-testid="setup-error">
          {message}
        </p>
      )}
      {rateLimitSeconds !== null && (
        <RateLimitAlert seconds={rateLimitSeconds} testId="setup-rate-limited" />
      )}
      {network && (
        <div className="flex flex-col gap-2" data-testid="setup-network-error">
          <p className="text-sm text-danger">{networkText}</p>
          <Button variant="ghost" data-testid="setup-retry" onClick={onRetry}>
            {retryText}
          </Button>
        </div>
      )}
    </div>
  );
}

export function SetupTwoFactorPage() {
  const { setupStart, setupConfirm, setupComplete, cancelPending } = useAuth();
  const { t, errorText } = useI18n();
  const [stage, setStage] = useState<Stage>('loading');
  const [key, setKey] = useState<SetupKey | null>(null);
  const [code, setCode] = useState('');
  const [missing, setMissing] = useState(false);
  const [codes, setCodes] = useState<string[]>([]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [failure, setFailure] = useState<Failure>(null);
  const [busy, setBusy] = useState(false);
  const [copyNote, setCopyNote] = useState<'copied' | 'failed' | null>(null);
  const started = useRef(false);
  const codeRef = useRef<HTMLInputElement>(null);
  const [focusTick, setFocusTick] = useState(0);

  async function start() {
    setStage('loading');
    setFailure(null);
    const result = await setupStart();
    if (result.kind === 'ok') {
      setKey(result.key);
      setStage('key');
    } else if (result.kind === 'rejected') {
      setFailure({ kind: 'rejected', code: result.code });
      setStage('failed');
    } else if (result.kind === 'rate-limited') {
      setFailure({ kind: 'rate-limited', seconds: result.retryAfterSeconds });
      setStage('failed');
    } else if (result.kind === 'unreachable') {
      setFailure({ kind: 'network' });
      setStage('failed');
    }
    // `expired` and `locked` end this screen: the auth state shows L1 with the notice (BR18.5, BR24.2).
  }

  useEffect(() => {
    if (!started.current) {
      started.current = true;
      void start();
    }
    // `start` is stable enough for a one time call on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage === 'confirm') {
      codeRef.current?.focus();
    }
  }, [stage, focusTick]);

  // Leaving the page with the codes on screen loses them for good (BR18.4).
  useEffect(() => {
    if (stage !== 'codes') {
      return undefined;
    }
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [stage]);

  function describe(code: string): Failure {
    return { kind: 'rejected', code };
  }

  async function confirm(event?: FormEvent) {
    event?.preventDefault();
    if (busy) {
      return;
    }
    if (code.trim() === '') {
      setMissing(true);
      setFocusTick((tick) => tick + 1);
      return;
    }

    setMissing(false);
    setFailure(null);
    setBusy(true);
    const result = await setupConfirm(code.trim());
    setBusy(false);

    if (result.kind === 'ok') {
      setCodes(result.recoveryCodes);
      setCode('');
      setStage('codes');
    } else if (result.kind === 'invalid_code') {
      setFailure(describe('invalid_code'));
      setCode('');
      setFocusTick((tick) => tick + 1);
    } else if (result.kind === 'rejected') {
      setFailure(describe(result.code));
    } else if (result.kind === 'rate-limited') {
      setFailure({ kind: 'rate-limited', seconds: result.retryAfterSeconds });
    } else if (result.kind === 'unreachable') {
      setFailure({ kind: 'network' });
    }
  }

  async function complete() {
    if (busy || !acknowledged) {
      return;
    }
    setFailure(null);
    setBusy(true);
    const result = await setupComplete();
    setBusy(false);

    if (result.kind === 'rejected') {
      setFailure(describe(result.code));
    } else if (result.kind === 'rate-limited') {
      setFailure({ kind: 'rate-limited', seconds: result.retryAfterSeconds });
    } else if (result.kind === 'unreachable') {
      setFailure({ kind: 'network' });
    }
    // `ok` opens the shell, `expired` and `locked` return to L1: all replace this screen.
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setCopyNote('copied');
    } catch {
      setCopyNote('failed');
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([`${codes.join('\n')}\n`], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = DOWNLOAD_NAME;
    link.click();
    URL.revokeObjectURL(url);
  }

  function failureText(value: Failure): string | null {
    if (value?.kind !== 'rejected') {
      return null;
    }
    return value.code === 'validation_failed' ? t('setup.notReady') : errorText(value.code);
  }

  const message = failureText(failure);
  const network = failure?.kind === 'network';
  const feedback = (retry: () => void) => (
    <Feedback
      message={message}
      rateLimitSeconds={failure?.kind === 'rate-limited' ? failure.seconds : null}
      network={network}
      networkText={t('login.networkError')}
      retryText={t('common.retry')}
      onRetry={retry}
    />
  );

  return (
    <AuthCard title={t('setup.title')} testId="setup-card" wide>
      {stage === 'loading' && <p role="status">{t('common.loading')}</p>}

      {stage === 'failed' && (
        <>
          {feedback(() => void start())}
          {failure?.kind === 'rate-limited' && (
            <Button variant="ghost" onClick={() => void start()} data-testid="setup-retry">
              {t('common.retry')}
            </Button>
          )}
          <Button variant="ghost" onClick={() => void cancelPending()} data-testid="setup-back">
            {t('twoFactor.back')}
          </Button>
        </>
      )}

      {stage === 'key' && key && (
        <div className="flex flex-col gap-4" data-testid="setup-step-key">
          <h2 className="text-lg font-medium">{t('setup.step1.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('setup.step1.body')}</p>
          <div className="flex justify-center">
            <QrBoundary
              fallback={
                <p role="alert" className="text-sm text-danger" data-testid="setup-qr-failed">
                  {t('setup.qr.failed')}
                </p>
              }
            >
              <Suspense fallback={<p role="status">{t('setup.qr.loading')}</p>}>
                <QrCode value={key.otpauthUri} label={t('setup.qr.alt')} />
              </Suspense>
            </QrBoundary>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium" id="setup-secret-label">
              {t('setup.manualKey')}
            </span>
            <code
              className="select-all break-all rounded-md border border-border bg-muted p-2 text-sm"
              aria-labelledby="setup-secret-label"
              data-testid="setup-secret"
            >
              {key.secret}
            </code>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost" onClick={() => void cancelPending()} data-testid="setup-back">
              {t('twoFactor.back')}
            </Button>
            <Button onClick={() => setStage('confirm')} data-testid="setup-next">
              {t('setup.next')}
            </Button>
          </div>
        </div>
      )}

      {stage === 'confirm' && (
        <form
          noValidate
          onSubmit={(event) => void confirm(event)}
          className="flex flex-col gap-4"
          data-testid="setup-step-confirm"
          aria-busy={busy}
        >
          <h2 className="text-lg font-medium">{t('setup.step2.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('setup.step2.body')}</p>
          <div className="flex flex-col gap-1">
            <Label htmlFor="setup-code">{t('setup.code.label')}</Label>
            <Input
              id="setup-code"
              ref={codeRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              aria-invalid={missing || failure?.kind === 'rejected'}
              aria-describedby="setup-code-error"
              data-testid="setup-code"
            />
            <p
              id="setup-code-error"
              role="alert"
              className="text-sm text-danger"
              data-testid="setup-code-error"
              hidden={!missing}
            >
              {missing ? t('twoFactor.codeRequired') : ''}
            </p>
          </div>
          {feedback(() => void confirm())}
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost" onClick={() => void cancelPending()} data-testid="setup-back">
              {t('twoFactor.back')}
            </Button>
            <Button type="submit" disabled={busy} data-testid="setup-confirm">
              {busy ? t('setup.confirming') : t('setup.confirm')}
            </Button>
          </div>
        </form>
      )}

      {stage === 'codes' && (
        <div className="flex flex-col gap-4" data-testid="setup-step-codes">
          <h2 className="text-lg font-medium">{t('setup.step3.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('setup.step3.body')}</p>
          <ol
            aria-label={t('setup.codes.label')}
            className="grid grid-cols-2 gap-2 rounded-md border border-border bg-muted p-3 text-sm"
            data-testid="setup-codes"
          >
            {codes.map((item) => (
              <li key={item}>
                <code className="select-all">{item}</code>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => void copy()} data-testid="setup-copy">
              {t('setup.copy')}
            </Button>
            <Button variant="ghost" onClick={download} data-testid="setup-download">
              {t('setup.download')}
            </Button>
          </div>
          <p role="status" className="text-sm text-muted-foreground" data-testid="setup-copy-note">
            {copyNote === 'copied' && t('setup.copied')}
            {copyNote === 'failed' && t('setup.copyFailed')}
          </p>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
              className="mt-1"
              data-testid="setup-acknowledge"
            />
            <span>{t('setup.acknowledge')}</span>
          </label>
          {feedback(() => void complete())}
          <Button
            disabled={!acknowledged || busy}
            onClick={() => void complete()}
            data-testid="setup-complete"
          >
            {busy ? t('setup.completing') : t('setup.complete')}
          </Button>
        </div>
      )}
    </AuthCard>
  );
}
