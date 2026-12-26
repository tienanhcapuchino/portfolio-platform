'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
} from 'react';
import { CharacterCounter } from '@/components/contact/CharacterCounter';
import { ContactToast, type Toast } from '@/components/contact/ContactToast';
import { ProtoIcon } from '@/components/ui/ProtoIcon';
import { HoneypotField } from '@/components/contact/HoneypotField';
import { TurnstileField, type TurnstileHandle } from '@/components/contact/TurnstileField';
import { sendContact } from '@/lib/contact/send';
import {
  CONTACT_FIELDS,
  LIMITS,
  lengthOf,
  trimmed,
  validateContact,
  validateField,
  type ContactField,
  type ContactValues,
  type FieldErrorCode,
  type FieldErrors,
} from '@/lib/contact/validate';

/** Every text of the form, translated on the server so the dictionaries stay out of the bundle. */
export interface ContactTexts {
  readonly labels: Record<ContactField, string>;
  readonly required: string;
  /** With `{min}` and `{max}`. */
  readonly errors: Record<FieldErrorCode, string>;
  readonly emailFormat: string;
  readonly send: string;
  readonly sending: string;
  /** On the button while a press waits for the check. */
  readonly verifying: string;
  /** With `{count}`. */
  readonly counterRemaining: string;
  readonly counterOver: string;
  readonly verification: string;
  readonly sent: string;
  readonly notVerified: string;
  /** The same while the press is held: nothing has to be pressed again. */
  readonly held: string;
  readonly verificationBroken: string;
  readonly rateLimited: string;
  /** With `{minutes}`. */
  readonly rateLimitedMinutes: string;
  readonly failed: string;
  readonly close: string;
}

export interface ContactFormProps {
  readonly language: string;
  readonly siteKey: string;
  readonly texts: ContactTexts;
  /** What follows the button inside the form: the note on the use of the details. */
  readonly footer?: React.ReactNode;
}

const EMPTY: ContactValues = { name: '', email: '', body: '' };

const never = () => () => undefined;

export function ContactForm({ language, siteKey, texts, footer }: ContactFormProps) {
  // False on the server and during hydration: the button stays off, so the browser can never send
  // the form by itself and put its content in the address (NFR1.2).
  const ready = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const [values, setValues] = useState<ContactValues>(EMPTY);
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const [wanted, setWanted] = useState(false);
  // A press that came before the token: the form is sent as soon as there is one (V16.4).
  const [verifying, setVerifying] = useState(false);
  const waiting = useRef(false);
  const deliverWaiting = useRef<(token: string) => void>(() => undefined);
  const [toast, setToast] = useState<Toast | null>(null);
  const busy = useRef(false);
  const token = useRef<string | null>(null);
  const turnstile = useRef<TurnstileHandle>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const bodyField = useRef<HTMLTextAreaElement>(null);

  const change =
    (field: ContactField) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setWanted(true);
      setValues((current) => ({ ...current, [field]: value }));
      // A field that already shows an error is checked again while it is corrected.
      if (errors[field]) {
        setErrors((current) => ({ ...current, [field]: validateField(field, value) ?? undefined }));
      }
    };

  const stopWaiting = useCallback(() => {
    waiting.current = false;
    busy.current = false;
    setVerifying(false);
  }, []);

  const onToken = useCallback((value: string | null) => {
    token.current = value;
    if (value === null) {
      return;
    }
    setToast((current) => (current?.verification ? null : current));
    if (waiting.current) {
      waiting.current = false;
      setVerifying(false);
      deliverWaiting.current(value);
    }
  }, []);

  const onBroken = useCallback(() => {
    if (waiting.current) {
      stopWaiting();
    }
    setToast({ kind: 'error', message: texts.verificationBroken, verification: true });
  }, [stopWaiting, texts.verificationBroken]);

  const onExpired = useCallback(() => {
    if (waiting.current) {
      stopWaiting();
      setToast({ kind: 'error', message: texts.notVerified, verification: true });
    }
  }, [stopWaiting, texts.notVerified]);

  const closeToast = () => {
    setToast(null);
    submit.current?.focus();
  };
  const expireToast = useCallback(() => setToast(null), []);

  const showErrors = (found: FieldErrors) => {
    setErrors(found);
    const first = CONTACT_FIELDS.find((field) => found[field]);
    if (first === 'name') {
      nameField.current?.focus();
    } else if (first === 'email') {
      emailField.current?.focus();
    } else if (first === 'body') {
      bodyField.current?.focus();
    }
  };

  const send = async () => {
    setWanted(true);
    const found = validateContact(values);
    if (Object.values(found).some(Boolean)) {
      showErrors(found);
      return;
    }
    setErrors({});
    const current = token.current;
    if (current === null) {
      // Held until the check answers; `busy` keeps a second press out.
      busy.current = true;
      waiting.current = true;
      setVerifying(true);
      setToast({ kind: 'error', message: texts.held, verification: true });
      turnstile.current?.retryIfBroken();
      return;
    }
    await deliver(current);
  };

  const deliver = async (current: string) => {
    busy.current = true;
    setSending(true);
    setToast(null);
    const result = await sendContact({
      name: trimmed(values.name),
      email: trimmed(values.email),
      body: trimmed(values.body),
      turnstileToken: current,
      website,
    });
    busy.current = false;
    setSending(false);
    turnstile.current?.reset();
    if (result.kind === 'sent') {
      setValues(EMPTY);
      setWebsite('');
      setToast({ kind: 'success', message: texts.sent });
      nameField.current?.focus();
    } else if (result.kind === 'invalid') {
      showErrors(result.errors);
    } else if (result.kind === 'rate-limited') {
      const message =
        result.minutes === null
          ? texts.rateLimited
          : texts.rateLimitedMinutes.replace('{minutes}', String(result.minutes));
      setToast({ kind: 'error', message });
    } else {
      setToast({ kind: 'error', message: texts.failed });
    }
  };

  // The fields are read only while a press waits, so what is sent is what was there when it was pressed.
  useEffect(() => {
    deliverWaiting.current = (value) => void deliver(value);
  });

  const onFocus = (event: FocusEvent<HTMLFormElement>) => {
    // A field, not the button: the check is fetched while the visitor writes, so it is often done before the press.
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      setWanted(true);
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!busy.current) {
      void send();
    }
  };

  const errorText = (field: ContactField): string | null => {
    const code = errors[field];
    if (!code) {
      return null;
    }
    const text =
      field === 'email' && code === 'invalid_format' ? texts.emailFormat : texts.errors[code];
    return text
      .replace('{min}', String(LIMITS[field].min))
      .replace('{max}', String(LIMITS[field].max));
  };

  const shared = (field: ContactField) => ({
    id: `contact-${field}`,
    name: field,
    value: values[field],
    onChange: change(field),
    // Read only before the page is ready, so no text can be typed that the form would not know of.
    readOnly: !ready || sending || verifying,
    'aria-required': true,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': `contact-${field}-error`,
    'data-testid': `contact-${field}`,
  });

  const row = (field: ContactField) => ({
    label: (
      <label htmlFor={`contact-${field}`}>
        {texts.labels[field]} <span className="req">{texts.required}</span>
      </label>
    ),
    error: (
      <div
        className="err"
        id={`contact-${field}-error`}
        aria-live="polite"
        data-testid={`contact-${field}-error`}
      >
        {errors[field] ? errorText(field) : null}
      </div>
    ),
  });

  const name = row('name');
  const email = row('email');
  const body = row('body');

  return (
    <form method="post" noValidate onSubmit={onSubmit} onFocus={onFocus} data-testid="contact-form">
      <div className="field">
        {name.label}
        <input {...shared('name')} ref={nameField} type="text" autoComplete="name" />
        {name.error}
      </div>
      <div className="field">
        {email.label}
        <input {...shared('email')} ref={emailField} type="email" autoComplete="email" />
        {email.error}
      </div>
      <div className="field">
        {body.label}
        <textarea {...shared('body')} ref={bodyField} />
        {body.error}
        <CharacterCounter
          length={lengthOf(values.body)}
          max={LIMITS.body.max}
          remaining={texts.counterRemaining}
          over={texts.counterOver}
        />
      </div>
      <HoneypotField value={website} onChange={setWebsite} />
      <TurnstileField
        ref={turnstile}
        siteKey={siteKey}
        language={language}
        label={texts.verification}
        load={wanted}
        onToken={onToken}
        onBroken={onBroken}
        onExpired={onExpired}
      />
      <div>
        <button
          ref={submit}
          type="submit"
          className="btn primary"
          disabled={!ready}
          aria-disabled={sending || verifying || undefined}
          data-testid="contact-submit"
        >
          <ProtoIcon name="mail" />
          {verifying ? texts.verifying : sending ? texts.sending : texts.send}
        </button>
      </div>
      {footer}
      <ContactToast
        toast={toast}
        closeLabel={texts.close}
        onClose={closeToast}
        onExpire={expireToast}
      />
    </form>
  );
}
