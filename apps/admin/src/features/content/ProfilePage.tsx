import { useEffect, useMemo, useState, useRef } from 'react';
import type { FormEvent } from 'react';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { ConflictDialog } from './ConflictDialog';
import type { ConflictRow } from './ConflictDialog';
import type { FieldIssue, Language, ProfileDto, ProfileRequest } from './contentApi';
import { DraftRestoreBanner } from './DraftRestoreBanner';
import { draftKeyOf } from './draftKeys';
import { issueText, issuesFor, languagesWithIssues } from './issueText';
import { LanguageTabs, tabLabelId, tabPanelId } from './LanguageTabs';
import { LANGUAGES, LIMITS, linkKindOf, localizedBody, localizedOf } from './limits';
import { HobbiesEditor, newHobbyKey } from './HobbiesEditor';
import type { HobbyRow } from './HobbiesEditor';
import { imageBaseOf, MediaPickerDialog } from './MediaPickerDialog';
import { linksValid, newLinkKey, ProfileLinksEditor } from './ProfileLinksEditor';
import type { LinkRow } from './ProfileLinksEditor';
import { SaveStatus } from './SaveStatus';
import type { SaveState } from './SaveStatus';
import { TextField } from './TextField';
import { useContentApi } from './useContentApi';
import { useDraftBackup } from './useDraftBackup';
import { useLoaded } from './useLoaded';

type L = { vi: string; en: string };
interface Form {
  fullName: L;
  headline: L;
  summary: L;
  statement: L;
  availabilityLine: L;
  hobbies: HobbyRow[];
  links: LinkRow[];
  avatarMediaId: string | null;
}

function formOf(profile: ProfileDto): Form {
  return {
    fullName: localizedOf(profile.fullName),
    headline: localizedOf(profile.headline),
    summary: localizedOf(profile.summary),
    statement: localizedOf(profile.statement),
    availabilityLine: localizedOf(profile.showcase?.availabilityLine),
    hobbies: [...(profile.hobbies ?? [])]
      .sort((a, b) => Number(a.displayOrder) - Number(b.displayOrder))
      .map((hobby) => ({
        key: newHobbyKey(),
        icon: hobby.icon ?? '',
        text: localizedOf(hobby.text),
      })),
    links: [...profile.links]
      .sort((a, b) => Number(a.displayOrder) - Number(b.displayOrder))
      .map((link) => ({
        key: newLinkKey(),
        kind: linkKindOf(link.kind),
        label: link.label ?? '',
        url: link.url,
      })),
    avatarMediaId: profile.avatarMediaId,
  };
}

const TEXTS = ['fullName', 'headline', 'summary', 'statement', 'availabilityLine'] as const;

function fieldsOf(form: Form): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const name of TEXTS) {
    for (const lang of LANGUAGES) {
      fields[`${name}.${lang}`] = form[name][lang];
    }
  }
  return fields;
}

function formFrom(fields: Record<string, string>, base: Form): Form {
  const next: Form = { ...base };
  for (const name of TEXTS) {
    next[name] = {
      vi: fields[`${name}.vi`] ?? base[name].vi,
      en: fields[`${name}.en`] ?? base[name].en,
    };
  }
  return next;
}

const comparable = (form: Form) =>
  JSON.stringify({
    ...form,
    links: form.links.map(({ kind, label, url }) => ({ kind, label, url })),
    hobbies: form.hobbies.map(({ icon, text }) => ({ icon, text })),
  });

const isProfile = (value: unknown): value is ProfileDto =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as ProfileDto).version === 'number' &&
  Array.isArray((value as ProfileDto).links);

/** The profile of the owner (BR5): there is one, it is only read and edited, and it is always public. */
export function ProfilePage({ config }: { config: RuntimeConfig }) {
  const { t } = useI18n();
  const api = useContentApi(config);
  const loaded = useLoaded<ProfileDto>(() => api.getProfile(), 'profile');

  if (loaded.result === null) {
    return (
      <p role="status" data-testid="profile-loading">
        {t('common.loading')}
      </p>
    );
  }
  if (loaded.result.kind !== 'ok') {
    return (
      <section className="flex flex-col gap-3" data-testid="profile-failed">
        <h1 className="text-xl font-semibold">{t('content.profile.title')}</h1>
        <p role="alert" className="text-danger">
          {t('content.editor.loadFailed')}
        </p>
        <div>
          <Button className="min-h-11" data-testid="profile-retry" onClick={loaded.reload}>
            {t('common.retry')}
          </Button>
        </div>
      </section>
    );
  }
  return <ProfileEditor key={loaded.result.data.id} config={config} initial={loaded.result.data} />;
}

function ProfileEditor({ config, initial }: { config: RuntimeConfig; initial: ProfileDto }) {
  const { t } = useI18n();
  const api = useContentApi(config);
  const toast = useToast();
  const imageBase = useMemo(() => imageBaseOf(config), [config]);
  const [stored, setStored] = useState<ProfileDto>(initial);
  const [form, setForm] = useState<Form>(() => formOf(initial));
  const [lang, setLang] = useState<Language>('en');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [showLinkErrors, setShowLinkErrors] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [conflict, setConflict] = useState<{
    rows: ConflictRow[];
    current: ProfileDto | null;
  } | null>(null);
  const [picking, setPicking] = useState(false);

  const backup = useDraftBackup(draftKeyOf('profile', stored.id));
  const base = useMemo(() => formOf(stored), [stored]);
  const dirty = comparable(form) !== comparable(base);
  const { save: keepText } = backup;

  useEffect(() => {
    if (dirty) {
      keepText(stored.version, fieldsOf(form));
    }
  }, [dirty, form, stored.version, keepText]);

  const offer =
    backup.saved !== null &&
    JSON.stringify(fieldsOf(formFrom(backup.saved.fields, base))) !== JSON.stringify(fieldsOf(form))
      ? backup.saved
      : null;

  // What is on the screen when the answer of a save arrives, which may be more than what was sent.
  const latest = useRef(form);
  useEffect(() => {
    latest.current = form;
  }, [form]);

  function change(next: Partial<Form>) {
    setForm((current) => ({ ...current, ...next }));
    // Typing while a save is on its way does not open the Save button again.
    setStatus((current) => (current === 'saving' ? current : 'idle'));
  }

  const rowsFor = (mine: Form, theirs: Form): ConflictRow[] =>
    TEXTS.flatMap((name) =>
      LANGUAGES.map((which) => ({
        id: `${name}-${which}`,
        label: `${t(`content.field.${name}`)} (${t(which === 'en' ? 'content.lang.en' : 'content.lang.vi')})`,
        mine: mine[name][which],
        theirs: theirs[name][which],
      })),
    );

  function openConflict(current: unknown) {
    const theirs = isProfile(current) ? current : null;
    setConflict({ rows: rowsFor(form, theirs ? formOf(theirs) : base), current: theirs });
    setStatus('idle');
  }

  function loadLatest() {
    const latest = conflict?.current ?? null;
    setConflict(null);
    backup.clear();
    setIssues([]);
    if (latest) {
      setStored(latest);
      setForm(formOf(latest));
    } else {
      void api.getProfile().then((result) => {
        if (result.kind === 'ok') {
          setStored(result.data);
          setForm(formOf(result.data));
        }
      });
    }
  }

  function restoreDraft() {
    const draft = backup.saved;
    if (!draft) return;
    if (draft.version === stored.version) {
      setForm(formFrom(draft.fields, base));
      backup.take();
      return;
    }
    setConflict({ rows: rowsFor(formFrom(draft.fields, base), base), current: stored });
  }

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (status === 'saving') return;
    if (!linksValid(form.links)) {
      setShowLinkErrors(true);
      return;
    }
    setStatus('saving');
    setIssues([]);
    setBanner(null);
    const request: ProfileRequest = {
      fullName: localizedBody(form.fullName),
      headline: localizedBody(form.headline),
      summary: localizedBody(form.summary),
      statement: localizedBody(form.statement),
      hobbies: form.hobbies
        .filter((row) => row.text.vi.trim() !== '' || row.text.en.trim() !== '')
        .map((row, index) => ({
          icon: row.icon,
          text: localizedBody(row.text),
          displayOrder: index,
        })),
      links: form.links.map((row, index) => ({
        kind: row.kind,
        label: row.label.trim() === '' ? null : row.label,
        url: row.url.trim(),
        displayOrder: index,
      })),
      avatarMediaId: form.avatarMediaId,
      // The showcase is replaced as a whole: what is stored goes back with the line. Without either, nothing is sent.
      ...(stored.showcase || form.availabilityLine.vi.trim() || form.availabilityLine.en.trim()
        ? {
            showcase: {
              ...stored.showcase,
              availabilityLine: localizedBody(form.availabilityLine),
            },
          }
        : {}),
    };
    const result = await api.updateProfile(stored.version, request);
    switch (result.kind) {
      case 'ok':
        setStored(result.data);
        setShowLinkErrors(false);
        if (comparable(latest.current) === comparable(form)) {
          backup.clear();
          setForm(formOf(result.data));
          setStatus('saved');
        } else {
          // Typed on during the save: that text stays, not saved yet, over the new version.
          setStatus('idle');
        }
        break;
      case 'conflict':
        openConflict(result.current);
        break;
      case 'not-found':
        setStatus('idle');
        if (result.target === 'media') {
          setBanner(t('content.failure.mediaGone'));
          change({ avatarMediaId: null });
        } else {
          toast.show(t('content.failure.gone'), { persistent: true });
        }
        break;
      case 'invalid': {
        setStatus('idle');
        setIssues(result.errors);
        const first = result.errors.find((issue) => issue.lang)?.lang;
        if (first) setLang(first);
        break;
      }
      case 'too-large':
        setStatus('idle');
        setBanner(t('content.failure.tooLarge'));
        break;
      case 'unauthenticated':
        backup.flush();
        break;
      default:
        setStatus('failed');
    }
  }

  const tabWarnings = languagesWithIssues(issues);
  const displayed: SaveState =
    status === 'saving'
      ? 'saving'
      : status === 'failed'
        ? 'failed'
        : dirty
          ? 'dirty'
          : status === 'saved'
            ? 'saved'
            : 'clean';
  const errorsOf = (field: string) =>
    issuesFor(issues, field, lang).map((issue) => issueText(t, issue, LIMITS.profileSummary));
  const linkErrors = issues.filter(
    (issue) => issue.field === 'links' || issue.field.startsWith('links'),
  );

  return (
    <section
      aria-labelledby="profile-heading"
      className="flex flex-col gap-4"
      data-testid="profile-page"
    >
      <h1 id="profile-heading" className="text-xl font-semibold">
        {t('content.profile.title')}
      </h1>
      <p className="text-sm text-muted-foreground">{t('content.profile.hint')}</p>
      {offer && (
        <DraftRestoreBanner draft={offer} onRestore={restoreDraft} onDiscard={backup.clear} />
      )}
      {banner && (
        <p role="alert" className="text-sm text-danger" data-testid="profile-banner">
          {banner}
        </p>
      )}
      <form className="flex flex-col gap-4" noValidate onSubmit={(event) => void save(event)}>
        <LanguageTabs
          testId="profile-tabs"
          selected={lang}
          warnings={tabWarnings}
          onSelect={setLang}
        />
        <div
          role="tabpanel"
          id={tabPanelId('profile-tabs')}
          aria-labelledby={tabLabelId('profile-tabs', lang)}
          className="flex flex-col gap-4"
        >
          <TextField
            label={t('content.field.fullName')}
            value={form.fullName[lang]}
            onChange={(value) => change({ fullName: { ...form.fullName, [lang]: value } })}
            max={LIMITS.profileName}
            errors={errorsOf('fullName')}
            testId="profile-name-input"
            lang={lang}
          />
          <TextField
            label={t('content.field.headline')}
            value={form.headline[lang]}
            onChange={(value) => change({ headline: { ...form.headline, [lang]: value } })}
            max={LIMITS.profileHeadline}
            errors={errorsOf('headline')}
            testId="profile-headline-input"
            lang={lang}
          />
          <TextField
            label={t('content.field.statement')}
            value={form.statement[lang]}
            onChange={(value) => change({ statement: { ...form.statement, [lang]: value } })}
            max={LIMITS.profileStatement}
            multiline
            rows={3}
            hint={t('content.field.statementHint')}
            errors={errorsOf('statement')}
            testId="profile-statement-input"
            lang={lang}
          />
          <TextField
            label={t('content.field.summary')}
            value={form.summary[lang]}
            onChange={(value) => change({ summary: { ...form.summary, [lang]: value } })}
            max={LIMITS.profileSummary}
            multiline
            rows={6}
            errors={errorsOf('summary')}
            testId="profile-summary-input"
            lang={lang}
          />
          <fieldset className="flex flex-col gap-2" data-testid="profile-showcase">
            <legend className="text-sm font-medium">{t('content.profile.showcase')}</legend>
            <TextField
              label={t('content.field.availabilityLine')}
              value={form.availabilityLine[lang]}
              onChange={(value) =>
                change({ availabilityLine: { ...form.availabilityLine, [lang]: value } })
              }
              max={LIMITS.availabilityLine}
              placeholder={
                lang === 'en'
                  ? 'Full-time or freelance · City or remote'
                  : 'Toàn thời gian hoặc freelance · Thành phố hoặc từ xa'
              }
              errors={errorsOf('showcase.availabilityLine')}
              testId="profile-availability-input"
              lang={lang}
            />
          </fieldset>
        </div>

        <HobbiesEditor
          rows={form.hobbies}
          lang={lang}
          onChange={(hobbies) => change({ hobbies })}
        />
        {issues.some((issue) => issue.field.startsWith('hobbies')) && (
          <p role="alert" className="text-sm text-danger" data-testid="profile-hobbies-error">
            {t('content.hobbies.serverError')}
          </p>
        )}

        <div className="flex flex-col gap-2" data-testid="profile-avatar">
          <span className="text-sm font-medium">{t('content.field.avatar')}</span>
          {form.avatarMediaId ? (
            <img
              src={`${imageBase}/api/public/media/${form.avatarMediaId}.webp`}
              alt={t('content.avatar.alt')}
              className="size-24 rounded-full border border-border object-cover"
              data-testid="profile-avatar-image"
            />
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="profile-avatar-none">
              {t('content.avatar.none')}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              variant="ghost"
              className="min-h-11"
              data-testid="profile-avatar-choose"
              onClick={() => setPicking(true)}
            >
              {t('content.avatar.choose')}
            </Button>
            {form.avatarMediaId && (
              <Button
                variant="ghost"
                className="min-h-11"
                data-testid="profile-avatar-remove"
                onClick={() => change({ avatarMediaId: null })}
              >
                {t('content.avatar.remove')}
              </Button>
            )}
          </div>
        </div>

        <ProfileLinksEditor
          links={form.links}
          showErrors={showLinkErrors}
          onChange={(links) => change({ links })}
        />
        {linkErrors.length > 0 && (
          <p role="alert" className="text-sm text-danger" data-testid="profile-links-error">
            {t('content.links.serverError')}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="submit"
            className="min-h-11"
            disabled={displayed === 'saving' || !dirty}
            data-testid="profile-save"
          >
            {t('content.save.button')}
          </Button>
          <SaveStatus state={displayed} onRetry={() => void save()} />
        </div>
      </form>

      {picking && (
        <MediaPickerDialog
          config={config}
          title={t('content.avatar.pickerTitle')}
          onPick={(item) => {
            change({ avatarMediaId: item.id });
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      )}
      {conflict && (
        <ConflictDialog
          rows={conflict.rows}
          onLoadLatest={loadLatest}
          onClose={() => setConflict(null)}
        />
      )}
    </section>
  );
}
