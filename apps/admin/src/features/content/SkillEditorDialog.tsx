import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/features/media/ModalDialog';
import { useI18n } from '@/i18n/I18nProvider';
import { ConflictDialog } from './ConflictDialog';
import type { ConflictRow } from './ConflictDialog';
import type { ContentApi, FieldIssue, Language, SkillDto, SkillRequest } from './contentApi';
import { DraftRestoreBanner } from './DraftRestoreBanner';
import { draftKeyOf } from './draftKeys';
import { issueText, issuesFor, languagesWithIssues } from './issueText';
import { LanguageTabs, tabLabelId, tabPanelId } from './LanguageTabs';
import { isBlank, LANGUAGES, LIMITS, localizedBody, localizedOf } from './limits';
import { TextField } from './TextField';
import { useDraftBackup } from './useDraftBackup';

type L = { vi: string; en: string };
interface Form {
  name: L;
  group: L;
}

const formOf = (item: SkillDto | null): Form =>
  item
    ? { name: localizedOf(item.name), group: localizedOf(item.group) }
    : { name: { vi: '', en: '' }, group: { vi: '', en: '' } };

const fieldsOf = (form: Form): Record<string, string> => ({
  'name.vi': form.name.vi,
  'name.en': form.name.en,
  'group.vi': form.group.vi,
  'group.en': form.group.en,
});

const formFrom = (fields: Record<string, string>, base: Form): Form => ({
  name: { vi: fields['name.vi'] ?? base.name.vi, en: fields['name.en'] ?? base.name.en },
  group: { vi: fields['group.vi'] ?? base.group.vi, en: fields['group.en'] ?? base.group.en },
});

const same = (a: Form, b: Form) => JSON.stringify(a) === JSON.stringify(b);

const isSkill = (value: unknown): value is SkillDto =>
  typeof value === 'object' && value !== null && typeof (value as SkillDto).version === 'number';

/** Creates or edits one skill (BR7.1): a name and a group in both languages, each at most 80 characters. */
export function SkillEditorDialog({
  api,
  item,
  onSaved,
  onGone,
  onClose,
}: {
  api: ContentApi;
  item: SkillDto | null;
  onSaved: (saved: SkillDto) => void;
  onGone: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [stored, setStored] = useState<SkillDto | null>(item);
  const [form, setForm] = useState<Form>(() => formOf(item));
  const [lang, setLang] = useState<Language>('en');
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [conflict, setConflict] = useState<{
    rows: ConflictRow[];
    current: SkillDto | null;
  } | null>(null);

  const backup = useDraftBackup(draftKeyOf('skill', item?.id ?? 'new'));
  const base = useMemo(() => formOf(stored), [stored]);
  const dirty = !same(form, base);
  const version = stored?.version ?? 0;
  const { save: keepText } = backup;

  useEffect(() => {
    if (dirty) keepText(version, fieldsOf(form));
  }, [dirty, form, version, keepText]);

  const offer =
    backup.saved !== null && !same(formFrom(backup.saved.fields, base), form) ? backup.saved : null;

  function requestClose() {
    if (busy) return;
    if (dirty) setAsking(true);
    else onClose();
  }

  const rowsFor = (mine: Form, theirs: Form): ConflictRow[] =>
    (['name', 'group'] as const).flatMap((field) =>
      LANGUAGES.map((which) => ({
        id: `${field}-${which}`,
        label: `${t(`content.field.${field}`)} (${t(which === 'en' ? 'content.lang.en' : 'content.lang.vi')})`,
        mine: mine[field][which],
        theirs: theirs[field][which],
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
    if (busy) return;
    setBusy(true);
    setFailed(null);
    setIssues([]);
    const request: SkillRequest = {
      name: localizedBody(form.name),
      group: localizedBody(form.group),
    };
    const result = stored
      ? await api.updateSkill(stored.id, stored.version, request)
      : await api.createSkill(request);
    setBusy(false);
    switch (result.kind) {
      case 'ok':
        backup.clear();
        onSaved(result.data);
        break;
      case 'conflict': {
        const theirs = isSkill(result.current) ? result.current : null;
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
  const warnings = useMemo(() => {
    const warn = new Set<Language>(languagesWithIssues(issues));
    for (const which of LANGUAGES) {
      const parts = [form.name[which], form.group[which]];
      if (parts.some((part) => !isBlank(part)) && parts.some((part) => isBlank(part)))
        warn.add(which);
    }
    return [...warn];
  }, [issues, form]);

  return (
    <ModalDialog
      titleId="skill-title"
      title={t(stored ? 'content.skills.editTitle' : 'content.skills.newTitle')}
      testId="skill-dialog"
      busy={busy}
      onClose={requestClose}
    >
      <form className="mt-3 flex flex-col gap-3" noValidate onSubmit={(event) => void save(event)}>
        {offer && <DraftRestoreBanner draft={offer} onRestore={restore} onDiscard={backup.clear} />}
        <LanguageTabs testId="skill-tabs" selected={lang} warnings={warnings} onSelect={setLang} />
        <div
          role="tabpanel"
          id={tabPanelId('skill-tabs')}
          aria-labelledby={tabLabelId('skill-tabs', lang)}
          className="flex flex-col gap-3"
        >
          <TextField
            label={t('content.field.name')}
            value={form.name[lang]}
            onChange={(value) => setForm({ ...form, name: { ...form.name, [lang]: value } })}
            max={LIMITS.skill}
            errors={errorsOf('name')}
            testId="skill-name-input"
            lang={lang}
          />
          <TextField
            label={t('content.field.group')}
            value={form.group[lang]}
            onChange={(value) => setForm({ ...form, group: { ...form.group, [lang]: value } })}
            max={LIMITS.skill}
            errors={errorsOf('group')}
            testId="skill-group-input"
            lang={lang}
          />
        </div>
        {failed && (
          <p role="alert" className="text-sm text-danger" data-testid="skill-error">
            {failed}
          </p>
        )}
        {asking && (
          <div
            role="alert"
            className="rounded-md border border-danger p-3"
            data-testid="skill-discard"
          >
            <p className="text-sm font-semibold text-danger">{t('content.discard.body')}</p>
            <div className="mt-2 flex justify-end gap-2">
              <Button
                variant="ghost"
                className="min-h-11"
                data-autofocus
                data-testid="skill-keep"
                onClick={() => setAsking(false)}
              >
                {t('content.discard.keep')}
              </Button>
              <Button className="min-h-11" data-testid="skill-discard-confirm" onClick={onClose}>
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
            data-testid="skill-cancel"
            onClick={requestClose}
          >
            {t('common.cancel')}
          </Button>
          <Button type="submit" className="min-h-11" disabled={busy} data-testid="skill-save">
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
