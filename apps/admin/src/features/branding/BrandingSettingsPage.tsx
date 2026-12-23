import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { MediaRef } from '@portfolio/api-client';
import type { ThemeId } from '@portfolio/design-tokens';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/features/content/ConfirmDialog';
import { TextField } from '@/features/content/TextField';
import { useLoaded } from '@/features/content/useLoaded';
import { ModalDialog } from '@/features/media/ModalDialog';
import { useI18n } from '@/i18n/I18nProvider';
import type { I18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';
import type { RuntimeConfig } from '@/lib/config';
import { BrandingConflictDialog } from './BrandingConflictDialog';
import { useBranding } from './BrandingProvider';
import {
  CLOSING_TEXT_MAX,
  CLOSING_TITLE_MAX,
  COPYRIGHT_MAX,
  FAVICON_MIN_EDGE,
  FIELD_ORDER,
  SITE_NAME_MAX,
  fieldElementId,
  formOf,
  groupOfField,
  isDirty,
  isSettings,
  requestOf,
  resetGroup,
  validateForm,
} from './brandingModel';
import type {
  BrandingForm,
  GroupId,
  LocalIssue,
  LogoDisplayMode,
  LogoSetName,
  LogoVariant,
} from './brandingModel';
import type { BrandingSettings } from './brandingApi';
import { ImagePicker } from './ImagePicker';
import { PreviewPane } from './PreviewPane';
import { ThemeCardList } from './ThemeCardList';
import { useBrandingApi } from './useBrandingApi';

type Status = 'idle' | 'saving' | 'saved' | 'failed' | 'invalid' | 'busy' | 'too-large' | 'session';

const FAILURE_TEXT: Partial<Record<Status, MessageKey>> = {
  failed: 'branding.status.failed',
  invalid: 'branding.status.invalid',
  busy: 'branding.status.busy',
  'too-large': 'branding.status.tooLarge',
  session: 'branding.status.sessionEnded',
};

const ISSUE_KEYS: Record<string, MessageKey> = {
  too_long: 'branding.issue.too_long',
  invalid_characters: 'branding.issue.invalid_characters',
  unknown_placeholder: 'branding.issue.unknown_placeholder',
  logo_light_required: 'branding.issue.logo_light_required',
  favicon_not_square: 'branding.issue.favicon_not_square',
  favicon_too_small: 'branding.issue.favicon_too_small',
  media_not_found: 'branding.issue.media_not_found',
  invalid_theme: 'branding.issue.invalid_theme',
  invalid_display_mode: 'branding.issue.invalid_display_mode',
};

function maxOfField(field: string): number {
  if (field === 'siteName') {
    return SITE_NAME_MAX;
  }
  if (field.startsWith('closingTitle')) {
    return CLOSING_TITLE_MAX;
  }
  return field.startsWith('closingText') ? CLOSING_TEXT_MAX : COPYRIGHT_MAX;
}

/** The text of one error, in the language of the admin; nothing of the API text is shown (BR13.3). */
function issueMessage(t: I18n['t'], issue: LocalIssue): string {
  return t(ISSUE_KEYS[issue.code] ?? 'branding.issue.invalid', {
    max: String(maxOfField(issue.field)),
    min: String(FAVICON_MIN_EDGE),
    pair: issue.detail ?? '',
  });
}

/** The elements that are not a plain id: the text fields of `TextField` are found by their test id. */
const TEXT_FIELDS: Record<string, string> = {
  siteName: 'branding-site-name',
  copyrightText: 'branding-copyright',
  'closingTitle.vi': 'branding-closing-title-vi',
  'closingTitle.en': 'branding-closing-title-en',
  'closingText.vi': 'branding-closing-text-vi',
  'closingText.en': 'branding-closing-text-en',
};

function focusField(field: string): void {
  const testId = TEXT_FIELDS[field];
  const element = testId
    ? document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
    : document.getElementById(fieldElementId(field));
  element?.focus();
}

const orderOf = (field: string) => {
  const index = FIELD_ORDER.indexOf(field);
  return index === -1 ? FIELD_ORDER.length : index;
};

const firstOf = (issues: readonly LocalIssue[]): LocalIssue | undefined =>
  [...issues].sort((a, b) => orderOf(a.field) - orderOf(b.field))[0];

const hasLogo = (form: BrandingForm, set: LogoSetName) =>
  form[set].light !== null || form[set].dark !== null;

/** The screen A7 (S1): the look of the site, in four groups, one Save, one record under a version (BR26). */
export function BrandingSettingsPage({ config }: { config: RuntimeConfig }) {
  const { t } = useI18n();
  const api = useBrandingApi(config);
  const loaded = useLoaded<BrandingSettings>(() => api.get(), 'branding');

  if (loaded.result === null) {
    return (
      <p role="status" data-testid="branding-loading">
        {t('branding.loading')}
      </p>
    );
  }
  if (loaded.result.kind !== 'ok') {
    return (
      <section className="flex flex-col gap-3" data-testid="branding-failed">
        <h1 className="text-xl font-semibold">{t('branding.title')}</h1>
        <p role="alert" className="text-danger">
          {t('branding.loadFailed')}
        </p>
        <div>
          <Button className="min-h-11" data-testid="branding-retry" onClick={loaded.reload}>
            {t('common.retry')}
          </Button>
        </div>
      </section>
    );
  }
  return <BrandingEditor config={config} initial={loaded.result.data} />;
}

function GroupSection({
  id,
  title,
  needsFix,
  onReset,
  children,
}: {
  id: GroupId;
  title: string;
  needsFix: boolean;
  onReset: () => void;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby={`branding-group-${id}`}
      className="flex flex-col gap-4 rounded-lg border border-border p-4"
      data-testid={`branding-group-${id}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`branding-group-${id}`} className="text-lg font-semibold">
          {title}
          {needsFix && (
            <span className="ml-2 text-sm text-danger" data-testid={`branding-group-${id}-flag`}>
              ! {t('branding.group.needsFix')}
            </span>
          )}
        </h2>
        <Button
          variant="ghost"
          className="min-h-11 border border-border"
          aria-label={t('branding.group.resetFor', { group: title })}
          data-testid={`branding-reset-${id}`}
          onClick={onReset}
        >
          {t('branding.group.reset')}
        </Button>
      </div>
      {children}
    </section>
  );
}

function BrandingEditor({ config, initial }: { config: RuntimeConfig; initial: BrandingSettings }) {
  const { t } = useI18n();
  const api = useBrandingApi(config);
  const shared = useBranding();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [stored, setStored] = useState<BrandingSettings>(initial);
  const [form, setForm] = useState<BrandingForm>(() => formOf(initial));
  const [own, setOwn] = useState(() => ({
    public: hasLogo(formOf(initial), 'publicLogo'),
    admin: hasLogo(formOf(initial), 'adminLogo'),
  }));
  const [serverIssues, setServerIssues] = useState<LocalIssue[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [resetting, setResetting] = useState<GroupId | null>(null);
  const [conflict, setConflict] = useState<{ current: unknown } | null>(null);
  const [needsBase, setNeedsBase] = useState(false);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const saving = useRef(false);

  const base = useMemo(() => formOf(stored), [stored]);
  const dirty = isDirty(form, base);
  const issues = useMemo(() => {
    const seen = new Set<string>();
    const list: LocalIssue[] = [];
    for (const issue of [...validateForm(form), ...serverIssues]) {
      const key = `${issue.field}|${issue.code}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(issue);
      }
    }
    return list;
  }, [form, serverIssues]);
  const errorsOf = (field: string): string[] =>
    issues.filter((issue) => issue.field === field).map((issue) => issueMessage(t, issue));
  const needsFix = (group: GroupId) => issues.some((issue) => groupOfField(issue.field) === group);

  // Leaving with unsaved changes asks first (BR26.4): closing or reloading the tab, and a click on a link of the app.
  useEffect(() => {
    if (!dirty) {
      return undefined;
    }
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const intercept = (event: MouseEvent) => {
      const plain = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey);
      const target = event.target instanceof Element ? event.target : null;
      const anchor = plain ? target?.closest('a[href]') : null;
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === '_blank') {
        return;
      }
      const destination = new URL(anchor.getAttribute('href') ?? '', window.location.origin);
      if (destination.origin !== window.location.origin || destination.pathname === pathname) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setLeaveTo(`${destination.pathname}${destination.search}${destination.hash}`);
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', intercept, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', intercept, true);
    };
  }, [dirty, pathname]);

  function change(update: (previous: BrandingForm) => BrandingForm) {
    setForm(update);
    setServerIssues([]);
    if (!saving.current) {
      setStatus('idle');
    }
  }

  function setLogo(set: LogoSetName, variant: LogoVariant, value: MediaRef | null) {
    change((previous) => ({ ...previous, [set]: { ...previous[set], [variant]: value } }));
  }

  function setOwnLogo(site: 'public' | 'admin', on: boolean) {
    setOwn((previous) => ({ ...previous, [site]: on }));
    if (!on) {
      const set = site === 'public' ? 'publicLogo' : 'adminLogo';
      change((previous) => ({ ...previous, [set]: { light: null, dark: null } }));
    }
  }

  function adopt(settings: BrandingSettings) {
    const next = formOf(settings);
    setStored(settings);
    setForm(next);
    setOwn({ public: hasLogo(next, 'publicLogo'), admin: hasLogo(next, 'adminLogo') });
    setServerIssues([]);
    setStatus('idle');
    setNeedsBase(false);
  }

  /** Reads the stored settings again to take their version as the base of the next save. */
  async function refreshBase(then: 'keep' | 'adopt') {
    const result = await api.get();
    if (result.kind !== 'ok' || !isSettings(result.data)) {
      setNeedsBase(true);
      return;
    }
    if (then === 'adopt') {
      adopt(result.data);
    } else {
      setStored(result.data);
      setNeedsBase(false);
    }
  }

  async function save() {
    if (saving.current) {
      return;
    }
    const local = validateForm(form);
    if (local.length > 0) {
      setStatus('invalid');
      focusField(firstOf(local)?.field ?? '');
      return;
    }
    saving.current = true;
    setStatus('saving');
    setServerIssues([]);
    const result = await api.put(stored.version, requestOf(form));
    saving.current = false;

    if (result.kind === 'ok' && isSettings(result.data)) {
      const next = formOf(result.data);
      setStored(result.data);
      setForm(next);
      setOwn((previous) => ({
        public: previous.public || hasLogo(next, 'publicLogo'),
        admin: previous.admin || hasLogo(next, 'adminLogo'),
      }));
      setStatus('saved');
      // The sidebar and the colours of the admin change at once (BR27.2).
      shared.refresh({ publicTheme: result.data.publicTheme, adminTheme: result.data.adminTheme });
    } else if (result.kind === 'invalid') {
      const reported = result.errors.map((error) => ({
        field: error.field,
        code: error.code,
        ...(error.detail === undefined ? {} : { detail: error.detail }),
      }));
      setServerIssues(reported);
      setStatus('invalid');
      focusField(firstOf(reported)?.field ?? '');
    } else if (result.kind === 'conflict') {
      setStatus('idle');
      setConflict({ current: result.current });
    } else if (result.kind === 'unauthenticated') {
      setStatus('session');
    } else if (result.kind === 'rate-limited') {
      setStatus('busy');
    } else if (result.kind === 'too-large') {
      setStatus('too-large');
    } else {
      setStatus('failed');
    }
  }

  function keepMine() {
    const current = conflict?.current;
    setConflict(null);
    if (isSettings(current)) {
      setStored(current);
      setNeedsBase(false);
    } else {
      void refreshBase('keep');
    }
  }

  function loadNew() {
    const current = conflict?.current;
    setConflict(null);
    if (isSettings(current)) {
      adopt(current);
    } else {
      void refreshBase('adopt');
    }
  }

  const failure = FAILURE_TEXT[status];
  let statusText = '';
  let statusState = 'clean';
  if (status === 'saving') {
    statusText = t('branding.status.saving');
    statusState = 'saving';
  } else if (failure) {
    statusText = t(failure);
    statusState = status;
  } else if (dirty) {
    statusText = t('branding.status.dirty');
    statusState = 'dirty';
  } else if (status === 'saved') {
    statusText = t('branding.status.saved');
    statusState = 'saved';
  }

  const groupTitle = (group: GroupId) => t(`branding.group.${group}`);
  const slot = (set: LogoSetName, variant: LogoVariant) => t(`branding.slot.${set}.${variant}`);
  function resetBody(group: GroupId): string {
    return `${t(`branding.reset.${group}`)} ${t('branding.reset.note')}`;
  }
  function setTheme(field: 'publicTheme' | 'adminTheme', value: ThemeId) {
    change((previous) => ({ ...previous, [field]: value }));
  }
  const picker = (set: LogoSetName, variant: LogoVariant) => (
    <ImagePicker
      config={config}
      imageBase={shared.imageBase}
      field={`${set}.${variant}`}
      slotLabel={slot(set, variant)}
      value={form[set][variant]}
      purpose="logo"
      errors={errorsOf(`${set}.${variant}`)}
      onChange={(value) => setLogo(set, variant, value)}
    />
  );
  const modes: readonly LogoDisplayMode[] = ['besideName', 'replacesName'];

  return (
    <div className="flex flex-col gap-4" data-testid="branding-page">
      <form
        noValidate
        className="flex flex-col gap-4"
        aria-busy={status === 'saving'}
        data-testid="branding-form"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-xl font-semibold">{t('branding.title')}</h1>
          <Button
            type="submit"
            className="min-h-11"
            disabled={status === 'saving' || needsBase}
            data-testid="branding-save"
          >
            {status === 'saving' ? t('branding.saving') : t('branding.save')}
          </Button>
        </div>
        <p
          role={failure ? 'alert' : 'status'}
          aria-live={failure ? 'assertive' : 'polite'}
          className={failure ? 'text-sm text-danger' : 'text-sm text-muted-foreground'}
          data-testid="branding-status"
          data-state={statusState}
        >
          {statusText}
        </p>
        {needsBase && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-2"
            data-testid="branding-base-failed"
          >
            <p className="text-sm text-danger">{t('branding.conflict.baseFailed')}</p>
            <Button
              variant="ghost"
              className="min-h-11"
              data-testid="branding-base-retry"
              onClick={() => void refreshBase('keep')}
            >
              {t('common.retry')}
            </Button>
          </div>
        )}

        <GroupSection
          id="logo"
          title={groupTitle('logo')}
          needsFix={needsFix('logo')}
          onReset={() => setResetting('logo')}
        >
          {picker('sharedLogo', 'light')}
          {picker('sharedLogo', 'dark')}
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={own.public}
              data-testid="branding-own-public"
              onChange={(event) => setOwnLogo('public', event.target.checked)}
            />
            {t('branding.own.public')}
          </label>
          {own.public && (
            <>
              {picker('publicLogo', 'light')}
              {picker('publicLogo', 'dark')}
            </>
          )}
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={own.admin}
              data-testid="branding-own-admin"
              onChange={(event) => setOwnLogo('admin', event.target.checked)}
            />
            {t('branding.own.admin')}
          </label>
          {own.admin && (
            <>
              {picker('adminLogo', 'light')}
              {picker('adminLogo', 'dark')}
            </>
          )}
          <fieldset className="m-0 min-w-0 border-0 p-0" data-testid="branding-mode">
            <legend className="mb-1 text-sm font-medium">{t('branding.mode.legend')}</legend>
            <div className="flex flex-col gap-1">
              {modes.map((mode, index) => (
                <label key={mode} className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="branding-display-mode"
                    value={mode}
                    id={index === 0 ? fieldElementId('logoDisplayMode') : undefined}
                    checked={form.logoDisplayMode === mode}
                    data-testid={`branding-mode-${mode}`}
                    onChange={() => change((previous) => ({ ...previous, logoDisplayMode: mode }))}
                  />
                  {t(`branding.mode.${mode}`)}
                </label>
              ))}
            </div>
            {errorsOf('logoDisplayMode').map((text) => (
              <p key={text} className="text-sm text-danger" data-testid="branding-mode-error">
                {text}
              </p>
            ))}
          </fieldset>
        </GroupSection>

        <GroupSection
          id="favicon"
          title={groupTitle('favicon')}
          needsFix={needsFix('favicon')}
          onReset={() => setResetting('favicon')}
        >
          <ImagePicker
            config={config}
            imageBase={shared.imageBase}
            field="favicon"
            slotLabel={t('branding.favicon.label')}
            value={form.favicon}
            purpose="favicon"
            errors={errorsOf('favicon')}
            hint={t('branding.favicon.hint', { min: String(FAVICON_MIN_EDGE) })}
            onChange={(value) => change((previous) => ({ ...previous, favicon: value }))}
          />
        </GroupSection>

        <GroupSection
          id="theme"
          title={groupTitle('theme')}
          needsFix={needsFix('theme')}
          onReset={() => setResetting('theme')}
        >
          <ThemeCardList
            site="public"
            value={form.publicTheme}
            errors={errorsOf('publicTheme')}
            onChange={(value) => setTheme('publicTheme', value)}
          />
          <ThemeCardList
            site="admin"
            value={form.adminTheme}
            errors={errorsOf('adminTheme')}
            onChange={(value) => setTheme('adminTheme', value)}
          />
        </GroupSection>

        <GroupSection
          id="text"
          title={groupTitle('text')}
          needsFix={needsFix('text')}
          onReset={() => setResetting('text')}
        >
          <TextField
            label={t('branding.text.siteName')}
            value={form.siteName}
            max={SITE_NAME_MAX}
            hint={t('branding.text.siteNameHint')}
            errors={errorsOf('siteName')}
            testId="branding-site-name"
            onChange={(value) => change((previous) => ({ ...previous, siteName: value }))}
          />
          <TextField
            label={t('branding.text.copyright')}
            value={form.copyrightText}
            max={COPYRIGHT_MAX}
            hint={t('branding.text.copyrightHint')}
            errors={errorsOf('copyrightText')}
            testId="branding-copyright"
            onChange={(value) => change((previous) => ({ ...previous, copyrightText: value }))}
          />
          <p className="m-0 text-sm text-muted-foreground">{t('branding.closing.hint')}</p>
          {(['vi', 'en'] as const).map((lang) => (
            <div key={lang} className="flex flex-col gap-3">
              <TextField
                label={t('branding.closing.titleLabel', { lang: lang.toUpperCase() })}
                value={form.closingTitle[lang]}
                max={CLOSING_TITLE_MAX}
                errors={errorsOf(`closingTitle.${lang}`)}
                testId={`branding-closing-title-${lang}`}
                lang={lang}
                onChange={(value) =>
                  change((previous) => ({
                    ...previous,
                    closingTitle: { ...previous.closingTitle, [lang]: value },
                  }))
                }
              />
              <TextField
                label={t('branding.closing.textLabel', { lang: lang.toUpperCase() })}
                value={form.closingText[lang]}
                max={CLOSING_TEXT_MAX}
                multiline
                rows={3}
                errors={errorsOf(`closingText.${lang}`)}
                testId={`branding-closing-text-${lang}`}
                lang={lang}
                onChange={(value) =>
                  change((previous) => ({
                    ...previous,
                    closingText: { ...previous.closingText, [lang]: value },
                  }))
                }
              />
            </div>
          ))}
        </GroupSection>
      </form>

      <PreviewPane
        form={form}
        fallbackName={shared.branding?.siteName ?? null}
        imageBase={shared.imageBase}
      />

      {resetting && (
        <ConfirmDialog
          testId="branding-reset-dialog"
          title={t('branding.reset.title', { group: groupTitle(resetting) })}
          body={resetBody(resetting)}
          confirmLabel={t('branding.reset.confirm')}
          busy={false}
          onConfirm={() => {
            const group = resetting;
            setResetting(null);
            change((previous) => resetGroup(previous, group));
            if (group === 'logo') {
              setOwn({ public: false, admin: false });
            }
          }}
          onClose={() => setResetting(null)}
        />
      )}
      {conflict && <BrandingConflictDialog onLoadNew={loadNew} onKeep={keepMine} />}
      {leaveTo !== null && (
        <ModalDialog
          titleId="branding-leave-title"
          title={t('branding.leave.title')}
          testId="branding-leave-dialog"
          role="alertdialog"
          onClose={() => setLeaveTo(null)}
        >
          <p className="mt-2 text-sm">{t('branding.leave.body')}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="ghost"
              className="min-h-11"
              data-autofocus
              data-testid="branding-leave-stay"
              onClick={() => setLeaveTo(null)}
            >
              {t('branding.leave.stay')}
            </Button>
            <Button
              className="min-h-11"
              data-testid="branding-leave-discard"
              onClick={() => {
                // Only a click on a link is held back, so this move goes through and the page is left as asked.
                const destination = leaveTo;
                setLeaveTo(null);
                void navigate(destination);
              }}
            >
              {t('branding.leave.discard')}
            </Button>
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
