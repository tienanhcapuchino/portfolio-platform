import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ModalDialog } from '@/features/media/ModalDialog';
import { useI18n } from '@/i18n/I18nProvider';
import { ConflictDialog } from './ConflictDialog';
import type { ConflictRow } from './ConflictDialog';
import type {
  ContentApi,
  ExperienceDto,
  ExperienceRequest,
  FieldIssue,
  Language,
} from './contentApi';
import { DraftRestoreBanner } from './DraftRestoreBanner';
import { draftKeyOf } from './draftKeys';
import { issueText, issuesFor, languagesWithIssues } from './issueText';
import { LanguageTabs, tabLabelId, tabPanelId } from './LanguageTabs';
import { experienceKindOf, isBlank, LANGUAGES, LIMITS, localizedBody, localizedOf } from './limits';
import { TextField } from './TextField';
import { useDraftBackup } from './useDraftBackup';

type L = { vi: string; en: string };
interface Achievement extends L {
  key: string;
}
interface Form {
  kind: string;
  organization: L;
  role: L;
  startMonth: string;
  endMonth: string;
  description: L;
  achievements: Achievement[];
  hideDates: boolean;
}

let counter = 0;
const nextKey = () => `achievement-${(counter += 1)}`;

const emptyForm = (): Form => ({
  kind: 'Work',
  organization: { vi: '', en: '' },
  role: { vi: '', en: '' },
  startMonth: '',
  endMonth: '',
  description: { vi: '', en: '' },
  achievements: [],
  hideDates: false,
});

function formOf(item: ExperienceDto | null): Form {
  if (!item) return emptyForm();
  return {
    kind: experienceKindOf(item.kind),
    organization: localizedOf(item.organization),
    role: localizedOf(item.role),
    startMonth: item.startMonth.slice(0, 7),
    endMonth: item.endMonth ? item.endMonth.slice(0, 7) : '',
    description: localizedOf(item.description),
    achievements: item.achievements.map((entry) => ({ key: nextKey(), ...localizedOf(entry) })),
    hideDates: item.hideDates === true,
  };
}

const TEXTS = ['organization', 'role', 'description'] as const;

function fieldsOf(form: Form): Record<string, string> {
  const fields: Record<string, string> = {
    kind: form.kind,
    startMonth: form.startMonth,
    endMonth: form.endMonth,
    hideDates: form.hideDates ? 'true' : 'false',
    achievements: JSON.stringify(form.achievements.map(({ vi, en }) => ({ vi, en }))),
  };
  for (const name of TEXTS) {
    for (const lang of LANGUAGES) {
      fields[`${name}.${lang}`] = form[name][lang];
    }
  }
  return fields;
}

function formFrom(fields: Record<string, string>, base: Form): Form {
  const next: Form = {
    ...base,
    kind: fields.kind ?? base.kind,
    startMonth: fields.startMonth ?? base.startMonth,
    endMonth: fields.endMonth ?? base.endMonth,
    hideDates: fields.hideDates === undefined ? base.hideDates : fields.hideDates === 'true',
  };
  for (const name of TEXTS) {
    next[name] = {
      vi: fields[`${name}.vi`] ?? base[name].vi,
      en: fields[`${name}.en`] ?? base[name].en,
    };
  }
  try {
    const parsed: unknown = JSON.parse(fields.achievements ?? '[]');
    if (Array.isArray(parsed)) {
      next.achievements = parsed.map((entry: { vi?: unknown; en?: unknown }) => ({
        key: nextKey(),
        vi: typeof entry.vi === 'string' ? entry.vi : '',
        en: typeof entry.en === 'string' ? entry.en : '',
      }));
    }
  } catch {
    // An unreadable list keeps the stored one.
  }
  return next;
}

const comparable = (form: Form) =>
  JSON.stringify({ ...form, achievements: form.achievements.map(({ vi, en }) => ({ vi, en })) });

const isExperience = (value: unknown): value is ExperienceDto =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as ExperienceDto).version === 'number';

/**
 * Creates or edits one experience (BR6.1): kind, the two months (an empty end means "present"), and per language the
 * organization, role, description and achievements. Escape asks before dropping text that is not saved (BR14.5).
 */
export function ExperienceDialog({
  api,
  item,
  onSaved,
  onGone,
  onClose,
}: {
  api: ContentApi;
  item: ExperienceDto | null;
  onSaved: (saved: ExperienceDto) => void;
  /** The item was deleted elsewhere: the list reloads. */
  onGone: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [stored, setStored] = useState<ExperienceDto | null>(item);
  const [form, setForm] = useState<Form>(() => formOf(item));
  const [lang, setLang] = useState<Language>('en');
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [conflict, setConflict] = useState<{
    rows: ConflictRow[];
    current: ExperienceDto | null;
  } | null>(null);

  const backup = useDraftBackup(draftKeyOf('experience', item?.id ?? 'new'));
  const base = useMemo(() => formOf(stored), [stored]);
  const dirty = comparable(form) !== comparable(base);
  const { save: keepText } = backup;
  const version = stored?.version ?? 0;

  useEffect(() => {
    if (dirty) keepText(version, fieldsOf(form));
  }, [dirty, form, version, keepText]);

  const offer =
    backup.saved !== null && comparable(formFrom(backup.saved.fields, base)) !== comparable(form)
      ? backup.saved
      : null;

  const monthsBad =
    form.endMonth !== '' && form.startMonth !== '' && form.endMonth < form.startMonth;

  function requestClose() {
    if (busy) return;
    if (dirty) setAsking(true);
    else onClose();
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

  function restore() {
    const draft = backup.saved;
    if (!draft) return;
    if (draft.version === version) {
      setForm(formFrom(draft.fields, base));
      backup.take();
    } else {
      setConflict({ rows: rowsFor(formFrom(draft.fields, base), base), current: stored });
    }
  }

  function loadLatest() {
    const latest = conflict?.current ?? null;
    setConflict(null);
    backup.clear();
    if (latest) {
      setStored(latest);
      setForm(formOf(latest));
      setIssues([]);
    } else {
      onGone();
    }
  }

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (busy || monthsBad) return;
    setBusy(true);
    setFailed(null);
    setIssues([]);
    const request: ExperienceRequest = {
      kind: form.kind,
      organization: localizedBody(form.organization),
      role: localizedBody(form.role),
      startMonth: form.startMonth === '' ? null : form.startMonth,
      endMonth: form.endMonth === '' ? null : form.endMonth,
      description: localizedBody(form.description),
      achievements: form.achievements
        .filter((entry) => !(isBlank(entry.vi) && isBlank(entry.en)))
        .map((entry) => localizedBody(entry)),
      hideDates: form.hideDates,
    };
    const result = stored
      ? await api.updateExperience(stored.id, stored.version, request)
      : await api.createExperience(request);
    setBusy(false);
    switch (result.kind) {
      case 'ok':
        backup.clear();
        onSaved(result.data);
        break;
      case 'conflict': {
        const theirs = isExperience(result.current) ? result.current : null;
        setConflict({ rows: rowsFor(form, theirs ? formOf(theirs) : base), current: theirs });
        break;
      }
      case 'not-found':
        onGone();
        break;
      case 'invalid': {
        setIssues(result.errors);
        const first = result.errors.find((issue) => issue.lang)?.lang;
        if (first) setLang(first);
        break;
      }
      case 'too-large':
        setFailed(t('content.failure.tooLarge'));
        break;
      case 'unauthenticated':
        backup.flush();
        break;
      default:
        setFailed(t('content.failure.generic'));
    }
  }

  const errorsOf = (field: string) =>
    issuesFor(issues, field, lang).map((issue) => issueText(t, issue));
  const otherErrors = issues.filter((issue) =>
    ['kind', 'startMonth', 'endMonth'].includes(issue.field),
  );
  const warnings = useMemo(() => {
    const warn = new Set<Language>(languagesWithIssues(issues));
    for (const which of LANGUAGES) {
      const parts = [form.organization[which], form.role[which]];
      if (parts.some((part) => !isBlank(part)) && parts.some((part) => isBlank(part)))
        warn.add(which);
    }
    return [...warn];
  }, [issues, form]);

  return (
    <ModalDialog
      titleId="experience-title"
      title={t(stored ? 'content.experience.editTitle' : 'content.experience.newTitle')}
      testId="experience-dialog"
      size="lg"
      busy={busy}
      onClose={requestClose}
    >
      <form className="mt-3 flex flex-col gap-4" noValidate onSubmit={(event) => void save(event)}>
        {offer && <DraftRestoreBanner draft={offer} onRestore={restore} onDiscard={backup.clear} />}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="experience-kind">{t('content.experience.kind')}</Label>
            <select
              id="experience-kind"
              value={form.kind}
              className="min-h-10 rounded-md border border-input bg-background px-2 text-sm"
              data-testid="experience-kind"
              onChange={(event) => setForm({ ...form, kind: event.target.value })}
            >
              <option value="Work">{t('content.experience.work')}</option>
              <option value="Freelance">{t('content.experience.freelance')}</option>
              <option value="Education">{t('content.experience.education')}</option>
              {/* A kind this build does not know is listed as it is, so the screen shows what is saved. */}
              {!['Work', 'Freelance', 'Education'].includes(form.kind) && (
                <option value={form.kind}>{form.kind}</option>
              )}
            </select>
          </div>
          <TextField
            label={t('content.experience.start')}
            type="month"
            value={form.startMonth}
            onChange={(value) => setForm({ ...form, startMonth: value })}
            errors={issues
              .filter((issue) => issue.field === 'startMonth')
              .map((issue) => issueText(t, issue))}
            testId="experience-start"
          />
          <TextField
            label={t('content.experience.end')}
            type="month"
            value={form.endMonth}
            onChange={(value) => setForm({ ...form, endMonth: value })}
            hint={t('content.experience.endHint')}
            errors={[
              ...(monthsBad ? [t('content.experience.monthsOrder')] : []),
              ...issues
                .filter((issue) => issue.field === 'endMonth')
                .map((issue) => issueText(t, issue)),
            ]}
            testId="experience-end"
          />
        </div>
        <label className="flex min-h-11 items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={form.hideDates}
            data-testid="experience-hide-dates"
            onChange={(event) => setForm({ ...form, hideDates: event.target.checked })}
          />
          <span>
            {t('content.experience.hideDates')}
            <span className="block text-xs text-muted-foreground">
              {t('content.experience.hideDatesHint')}
            </span>
          </span>
        </label>
        {otherErrors.some((issue) => issue.field === 'kind') && (
          <p role="alert" className="text-sm text-danger">
            {t('content.issue.invalid')}
          </p>
        )}

        <LanguageTabs
          testId="experience-tabs"
          selected={lang}
          warnings={warnings}
          onSelect={setLang}
        />
        <div
          role="tabpanel"
          id={tabPanelId('experience-tabs')}
          aria-labelledby={tabLabelId('experience-tabs', lang)}
          className="flex flex-col gap-3"
        >
          <TextField
            label={t('content.field.organization')}
            value={form.organization[lang]}
            onChange={(value) =>
              setForm({ ...form, organization: { ...form.organization, [lang]: value } })
            }
            max={LIMITS.organization}
            errors={errorsOf('organization')}
            testId="experience-organization"
            lang={lang}
          />
          <TextField
            label={t('content.field.role')}
            value={form.role[lang]}
            onChange={(value) => setForm({ ...form, role: { ...form.role, [lang]: value } })}
            max={LIMITS.role}
            errors={errorsOf('role')}
            testId="experience-role"
            lang={lang}
          />
          <TextField
            label={t('content.field.description')}
            value={form.description[lang]}
            onChange={(value) =>
              setForm({ ...form, description: { ...form.description, [lang]: value } })
            }
            max={LIMITS.description}
            multiline
            rows={4}
            errors={errorsOf('description')}
            testId="experience-description"
            lang={lang}
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">{t('content.experience.achievements')}</legend>
            {form.achievements.map((entry, index) => (
              <div
                key={entry.key}
                className="flex flex-col gap-1 rounded-md border border-border p-2"
                data-testid="achievement-row"
              >
                <TextField
                  label={t('content.experience.achievementN', { n: String(index + 1) })}
                  value={entry[lang]}
                  onChange={(value) =>
                    setForm({
                      ...form,
                      achievements: form.achievements.map((other) =>
                        other.key === entry.key ? { ...other, [lang]: value } : other,
                      ),
                    })
                  }
                  max={LIMITS.achievement}
                  errors={index === 0 ? errorsOf('achievements') : []}
                  testId={`experience-achievement-${index}`}
                  lang={lang}
                />
                <div>
                  <Button
                    variant="ghost"
                    className="min-h-11 text-danger"
                    aria-label={t('content.experience.removeAchievement', { n: String(index + 1) })}
                    data-testid={`experience-achievement-remove-${index}`}
                    onClick={() =>
                      setForm({
                        ...form,
                        achievements: form.achievements.filter((other) => other.key !== entry.key),
                      })
                    }
                  >
                    {t('content.links.remove')}
                  </Button>
                </div>
              </div>
            ))}
            <div>
              <Button
                variant="ghost"
                className="min-h-11"
                data-testid="experience-achievement-add"
                onClick={() =>
                  setForm({
                    ...form,
                    achievements: [...form.achievements, { key: nextKey(), vi: '', en: '' }],
                  })
                }
              >
                {t('content.experience.addAchievement')}
              </Button>
            </div>
          </fieldset>
        </div>

        {failed && (
          <p role="alert" className="text-sm text-danger" data-testid="experience-error">
            {failed}
          </p>
        )}
        {asking && (
          <div
            role="alert"
            className="rounded-md border border-danger p-3"
            data-testid="experience-discard"
          >
            <p className="text-sm font-semibold text-danger">{t('content.discard.body')}</p>
            <div className="mt-2 flex justify-end gap-2">
              <Button
                variant="ghost"
                className="min-h-11"
                data-autofocus
                data-testid="experience-keep"
                onClick={() => setAsking(false)}
              >
                {t('content.discard.keep')}
              </Button>
              <Button
                className="min-h-11"
                data-testid="experience-discard-confirm"
                onClick={onClose}
              >
                {t('content.discard.confirm')}
              </Button>
            </div>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            className="min-h-11"
            disabled={busy}
            data-testid="experience-cancel"
            onClick={requestClose}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            className="min-h-11"
            disabled={busy || monthsBad}
            data-testid="experience-save"
          >
            {busy ? t('common.working') : t('content.save.button')}
          </Button>
        </div>
      </form>
      {conflict && (
        <ConflictDialog
          rows={conflict.rows}
          onLoadLatest={loadLatest}
          onClose={() => setConflict(null)}
        />
      )}
    </ModalDialog>
  );
}
