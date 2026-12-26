import { useEffect, useMemo, useState, useRef } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { ConfirmDialog } from './ConfirmDialog';
import { ConflictDialog } from './ConflictDialog';
import type { ConflictRow } from './ConflictDialog';
import type {
  FieldIssue,
  Language,
  ProjectDto,
  ProjectRequest,
  PublishedProject,
  SlugOwner,
} from './contentApi';
import { DraftRestoreBanner } from './DraftRestoreBanner';
import { draftKeyOf } from './draftKeys';
import { formatDate } from './format';
import { issueText, issuesFor, languagesWithIssues } from './issueText';
import { LanguageTabs, tabLabelId, tabPanelId } from './LanguageTabs';
import {
  isBlank,
  isPublishedState,
  LANGUAGES,
  LIMITS,
  localizedBody,
  localizedOf,
  slugify,
} from './limits';
import { MarkdownEditor } from './MarkdownEditor';
import { imageBaseOf, MediaPickerDialog } from './MediaPickerDialog';
import { CaseFields, ProductionSystemFields, ProjectFactsFields } from './ProjectFactsFields';
import { ProjectFlowEditor } from './ProjectFlowEditor';
import { ProjectShowcaseFields } from './ProjectShowcaseFields';
import { emptyFacts, factsOf, factsRequest } from './projectFacts';
import type { Facts } from './projectFacts';
import { PublishDialog } from './PublishDialog';
import { SaveStatus } from './SaveStatus';
import type { SaveState } from './SaveStatus';
import { TextField } from './TextField';
import { useContentApi } from './useContentApi';
import { useDraftBackup } from './useDraftBackup';
import { useLoaded } from './useLoaded';

type L = { vi: string; en: string };

interface Form {
  slug: string;
  title: L;
  summary: L;
  body: L;
  coverMediaId: string | null;
  facts: Facts;
}

const emptyForm = (): Form => ({
  slug: '',
  title: { vi: '', en: '' },
  summary: { vi: '', en: '' },
  body: { vi: '', en: '' },
  coverMediaId: null,
  facts: emptyFacts(),
});

function formOf(project: ProjectDto | null): Form {
  return project
    ? {
        slug: project.slug,
        title: localizedOf(project.title),
        summary: localizedOf(project.summary),
        body: localizedOf(project.body),
        coverMediaId: project.coverMediaId,
        facts: factsOf(project),
      }
    : emptyForm();
}

/** The text of the form for the browser backup: the texts and the slug, nothing else (BR11.3). */
function fieldsOf(form: Form): Record<string, string> {
  const fields: Record<string, string> = { slug: form.slug };
  for (const lang of LANGUAGES) {
    fields[`title.${lang}`] = form.title[lang];
    fields[`summary.${lang}`] = form.summary[lang];
    fields[`body.${lang}`] = form.body[lang];
  }
  return fields;
}

function formFrom(fields: Record<string, string>, base: Form): Form {
  const pick = (name: string, fallback: string) => fields[name] ?? fallback;
  return {
    ...base,
    slug: pick('slug', base.slug),
    title: { vi: pick('title.vi', base.title.vi), en: pick('title.en', base.title.en) },
    summary: { vi: pick('summary.vi', base.summary.vi), en: pick('summary.en', base.summary.en) },
    body: { vi: pick('body.vi', base.body.vi), en: pick('body.en', base.body.en) },
  };
}

/** The ids of the steps and rows of the flow draft are only keys for the screen: two reads of one scenario differ in them. */
const withoutIds = (_key: string, value: unknown) => (_key === 'id' ? undefined : value);

const sameText = (a: Form, b: Form) =>
  JSON.stringify({ ...a, coverMediaId: null }, withoutIds) ===
  JSON.stringify({ ...b, coverMediaId: null }, withoutIds);

const changed = (a: Form, b: Form) =>
  !sameText(a, b) || a.slug !== b.slug || a.coverMediaId !== b.coverMediaId;

/** What the editor of a project just made takes over from the empty editor that made it: text typed during the save. */
interface TypedOn {
  readonly version: number;
  readonly form: Form;
}

const isProject = (value: unknown): value is ProjectDto =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as ProjectDto).version === 'number' &&
  typeof (value as ProjectDto).id === 'string';

/** The project the route names: `new` is an empty form, any other id is read first (BR1.x). */
export function ProjectEditorPage({ config }: { config: RuntimeConfig }) {
  const { id = '' } = useParams();
  const { t } = useI18n();
  const api = useContentApi(config);
  const isNew = id === 'new';
  const loaded = useLoaded<ProjectDto>(
    () => (isNew ? Promise.resolve({ kind: 'failed' as const }) : api.getProject(id)),
    isNew ? 'new' : id,
  );

  if (isNew) {
    return <ProjectEditor key="new" config={config} initial={null} />;
  }
  if (loaded.result === null) {
    return (
      <p role="status" data-testid="editor-loading">
        {t('common.loading')}
      </p>
    );
  }
  if (loaded.result.kind !== 'ok') {
    return (
      <section className="flex flex-col gap-3" data-testid="editor-failed">
        <h1 className="text-xl font-semibold">{t('content.projects.title')}</h1>
        <p role="alert" className="text-danger">
          {t(
            loaded.result.kind === 'not-found'
              ? 'content.failure.projectGone'
              : 'content.editor.loadFailed',
          )}
        </p>
        <div className="flex gap-2">
          {loaded.result.kind !== 'not-found' && (
            <Button className="min-h-11" data-testid="editor-retry" onClick={loaded.reload}>
              {t('common.retry')}
            </Button>
          )}
          <Link to="/projects" className="inline-flex min-h-11 items-center underline">
            {t('content.editor.back')}
          </Link>
        </div>
      </section>
    );
  }
  return <ProjectEditor key={loaded.result.data.id} config={config} initial={loaded.result.data} />;
}

function ProjectEditor({ config, initial }: { config: RuntimeConfig; initial: ProjectDto | null }) {
  const { t, lang: adminLang } = useI18n();
  const toast = useToast();
  const api = useContentApi(config);
  const navigate = useNavigate();
  const imageBase = useMemo(() => imageBaseOf(config), [config]);
  const [stored, setStored] = useState<ProjectDto | null>(initial);
  const carried = (useLocation().state as { typed?: TypedOn } | null)?.typed;
  const [form, setForm] = useState<Form>(() =>
    carried && carried.version === initial?.version ? carried.form : formOf(initial),
  );
  const [slugTouched, setSlugTouched] = useState(initial !== null);
  const [lang, setLang] = useState<Language>('en');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [slugOwner, setSlugOwner] = useState<{ slug: string; owner: SlugOwner | null } | null>(
    null,
  );
  const [banner, setBanner] = useState<string | null>(null);
  const [conflict, setConflict] = useState<{
    rows: ConflictRow[];
    current: ProjectDto | null;
    fromDraft: boolean;
  } | null>(null);
  const [dialog, setDialog] = useState<'publish' | 'unpublish' | 'trash' | 'cover' | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const backup = useDraftBackup(draftKeyOf('project', stored?.id ?? 'new'));
  const base = formOf(stored);
  const dirty = changed(form, base);
  const slugLocked = Boolean(
    stored?.publication.viFirstPublishedAt || stored?.publication.enFirstPublishedAt,
  );
  const inTrash = Boolean(stored?.deletedAt);
  const version = stored?.version ?? 0;
  const { save: keepText } = backup;

  useEffect(() => {
    if (dirty) {
      keepText(version, fieldsOf(form));
    }
  }, [dirty, form, version, keepText]);

  const offer =
    backup.saved !== null &&
    !sameText(formFrom(backup.saved.fields, { ...base, facts: form.facts }), form)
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

  function changeFacts(next: Partial<Facts>) {
    change({ facts: { ...form.facts, ...next } });
  }

  function setTitle(which: Language, value: string) {
    const title = { ...form.title, [which]: value };
    const patch: Partial<Form> = { title };
    if (!slugTouched && !slugLocked) {
      patch.slug = slugify(title.en || title.vi);
    }
    change(patch);
  }

  const rowsFor = (mine: Form, theirs: Form): ConflictRow[] => {
    const rows: ConflictRow[] = [
      { id: 'slug', label: t('content.field.slug'), mine: mine.slug, theirs: theirs.slug },
    ];
    for (const which of LANGUAGES) {
      const name = t(which === 'en' ? 'content.lang.en' : 'content.lang.vi');
      rows.push(
        {
          id: `title-${which}`,
          label: `${t('content.field.title')} (${name})`,
          mine: mine.title[which],
          theirs: theirs.title[which],
        },
        {
          id: `summary-${which}`,
          label: `${t('content.field.summary')} (${name})`,
          mine: mine.summary[which],
          theirs: theirs.summary[which],
        },
        {
          id: `body-${which}`,
          label: `${t('content.field.body')} (${name})`,
          mine: mine.body[which],
          theirs: theirs.body[which],
        },
      );
    }
    return rows;
  };

  function openConflict(current: unknown, mine: Form) {
    const theirs = isProject(current) ? current : null;
    setConflict({ rows: rowsFor(mine, formOf(theirs)), current: theirs, fromDraft: false });
    setStatus('idle');
  }

  function loadLatest() {
    if (!conflict) return;
    const latest = conflict.current;
    setConflict(null);
    backup.clear();
    if (latest) {
      setStored(latest);
      setForm(formOf(latest));
      setSlugTouched(true);
      setIssues([]);
    } else {
      void api.getProject(stored?.id ?? '').then((result) => {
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
    if (draft.version === version) {
      setForm(formFrom(draft.fields, { ...base, facts: form.facts }));
      backup.take();
      return;
    }
    // The item changed since the text was kept: the owner chooses in the conflict dialog, nothing is overwritten (BR11.4).
    setConflict({
      rows: rowsFor(formFrom(draft.fields, base), base),
      current: stored,
      fromDraft: true,
    });
  }

  function applyIssues(list: FieldIssue[]) {
    setIssues(list);
    const first = list.find((issue) => issue.lang)?.lang;
    if (first) setLang(first);
  }

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (status === 'saving' || inTrash) return;
    setStatus('saving');
    setIssues([]);
    setSlugOwner(null);
    setBanner(null);
    const request: ProjectRequest = {
      slug: form.slug.trim() === '' ? null : form.slug.trim(),
      title: localizedBody(form.title),
      summary: localizedBody(form.summary),
      body: localizedBody(form.body),
      coverMediaId: form.coverMediaId,
      ...factsRequest(form.facts),
    };
    const result = stored
      ? await api.updateProject(stored.id, stored.version, request)
      : await api.createProject(request);
    switch (result.kind) {
      case 'ok': {
        // Typed on during the save: that text stays, not saved yet, over the new version. A slug nobody touched since
        // is the one the server gave.
        const now = latest.current;
        const typedOn = changed(now, form);
        const kept = now.slug === form.slug ? { ...now, slug: result.data.slug } : now;
        if (!typedOn) {
          backup.clear();
          setStatus('saved');
        } else {
          setStatus('idle');
        }
        if (stored) {
          setStored(result.data);
          setForm(typedOn ? kept : formOf(result.data));
        } else {
          if (typedOn) {
            backup.clear();
          } else {
            toast.show(t('content.toast.created'));
          }
          void navigate(`/projects/${result.data.id}`, {
            replace: true,
            state: typedOn
              ? { typed: { version: result.data.version, form: kept } satisfies TypedOn }
              : null,
          });
        }
        break;
      }
      case 'conflict':
        openConflict(result.current, form);
        break;
      case 'state':
        toast.show(t('content.failure.projectDeleted'), { persistent: true });
        void navigate('/projects');
        break;
      case 'not-found':
        if (result.target === 'media') {
          setStatus('idle');
          setBanner(t('content.failure.mediaGone'));
          change({ coverMediaId: null });
        } else {
          toast.show(t('content.failure.projectGone'), { persistent: true });
          void navigate('/projects');
        }
        break;
      case 'slug-taken':
        setStatus('idle');
        setSlugOwner({ slug: form.slug, owner: result.owner });
        break;
      case 'invalid':
        setStatus('idle');
        applyIssues(result.errors);
        break;
      case 'too-large':
        setStatus('idle');
        setBanner(t('content.failure.tooLarge'));
        break;
      case 'unauthenticated':
        // The session guard ends the session; the text stays in the browser for the next visit (BR11.1).
        backup.flush();
        break;
      default:
        setStatus('failed');
    }
  }

  async function publish(mode: 'publish' | 'unpublish', languages: Language[]) {
    if (!stored) return;
    setBusy(true);
    setDialogError(null);
    const result =
      mode === 'publish'
        ? await api.publishProject(stored.id, stored.version, languages)
        : await api.unpublishProject(stored.id, stored.version, languages);
    setBusy(false);
    if (result.kind === 'ok') {
      const done: PublishedProject = result.data;
      setDialog(null);
      if (done.item) {
        setStored(done.item);
        // The text on screen is the stored text; a publish never changes it.
      }
      toast.show(
        done.warnings.includes('missing_translation')
          ? t('content.toast.publishedPartial')
          : t(mode === 'publish' ? 'content.toast.published' : 'content.toast.unpublished'),
      );
    } else if (result.kind === 'conflict') {
      setDialog(null);
      openConflict(result.current, form);
    } else if (result.kind === 'invalid') {
      setDialogError(
        result.errors
          .map((issue) => `${t(`content.field.${fieldKey(issue.field)}`)}: ${issueText(t, issue)}`)
          .join(' · '),
      );
    } else if (result.kind === 'state') {
      setDialog(null);
      toast.show(t('content.failure.projectDeleted'), { persistent: true });
      void navigate('/projects');
    } else if (result.kind !== 'unauthenticated') {
      setDialogError(t('content.failure.generic'));
    }
  }

  async function trash() {
    if (!stored) return;
    setBusy(true);
    setDialogError(null);
    const result = await api.trashProject(stored.id, stored.version);
    setBusy(false);
    if (result.kind === 'ok') {
      toast.show(
        t('content.toast.trashed', { title: stored.title.en ?? stored.title.vi ?? stored.slug }),
      );
      void navigate('/projects');
    } else if (result.kind === 'conflict') {
      setDialog(null);
      openConflict(result.current, form);
    } else if (result.kind !== 'unauthenticated') {
      setDialogError(t('content.failure.generic'));
    }
  }

  const tabWarnings = useMemo(() => {
    const warn = new Set<Language>(languagesWithIssues(issues));
    for (const which of LANGUAGES) {
      const parts = [form.title[which], form.summary[which], form.body[which]];
      if (parts.some((part) => !isBlank(part)) && parts.some((part) => isBlank(part))) {
        warn.add(which);
      }
    }
    return [...warn];
  }, [issues, form]);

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
    issuesFor(issues, field, lang).map((issue) => issueText(t, issue));
  const heading = stored
    ? (stored.title.en ?? stored.title.vi ?? stored.slug)
    : t('content.projects.new');
  const owner = slugOwner?.owner;
  const factErrors = {
    repositoryUrl: issuesFor(issues, 'repositoryUrl').map((issue) => issueText(t, issue)),
    demoUrl: issuesFor(issues, 'demoUrl').map((issue) => issueText(t, issue)),
    other: issues
      .filter((issue) => /^(metrics|tags|productionSystemBlock)/.test(issue.field))
      .map((issue) => issueText(t, issue)),
  };

  return (
    <section
      aria-labelledby="editor-heading"
      className="flex flex-col gap-4"
      data-testid="project-editor"
    >
      <Link
        to="/projects"
        className="inline-flex min-h-11 items-center text-sm underline"
        data-testid="editor-back"
      >
        {t('content.editor.back')}
      </Link>
      <h1 id="editor-heading" className="break-words text-xl font-semibold">
        {heading}
      </h1>

      {inTrash && (
        <p
          role="status"
          className="rounded-md border border-border bg-muted p-3 text-sm"
          data-testid="editor-in-trash"
        >
          {t('content.editor.inTrash')}
        </p>
      )}
      {offer && (
        <DraftRestoreBanner draft={offer} onRestore={restoreDraft} onDiscard={backup.clear} />
      )}
      {banner && (
        <p role="alert" className="text-sm text-danger" data-testid="editor-banner">
          {banner}
        </p>
      )}

      {stored && (
        <ul
          className="m-0 flex list-none flex-wrap gap-4 p-0 text-sm"
          data-testid="editor-publication"
        >
          {LANGUAGES.map((which) => {
            const published = isPublishedState(
              which === 'vi' ? stored.publication.vi : stored.publication.en,
            );
            const first =
              which === 'vi'
                ? stored.publication.viFirstPublishedAt
                : stored.publication.enFirstPublishedAt;
            return (
              <li key={which} data-testid={`editor-state-${which}`}>
                {t(which === 'en' ? 'content.lang.en' : 'content.lang.vi')}:{' '}
                {published
                  ? t('content.state.publishedSince', { date: formatDate(first, adminLang) })
                  : t('content.state.draft')}
              </li>
            );
          })}
        </ul>
      )}

      <form className="flex flex-col gap-4" noValidate onSubmit={(event) => void save(event)}>
        <div className="flex flex-col gap-1">
          <Label htmlFor="project-slug">{t('content.field.slug')}</Label>
          <Input
            id="project-slug"
            value={form.slug}
            disabled={slugLocked || inTrash}
            aria-invalid={errorsOf('slug').length > 0 || slugOwner !== null}
            aria-describedby="project-slug-hint project-slug-errors"
            data-testid="project-slug-input"
            onChange={(event) => {
              setSlugTouched(true);
              change({ slug: event.target.value });
            }}
          />
          <p
            id="project-slug-hint"
            className="text-xs text-muted-foreground"
            data-testid="project-slug-hint"
          >
            {slugLocked
              ? t('content.slug.locked')
              : t('content.slug.hint', { max: String(LIMITS.slug) })}
          </p>
          <div id="project-slug-errors" role="status" aria-live="polite">
            {errorsOf('slug').map((text) => (
              <p key={text} className="text-sm text-danger" data-testid="project-slug-error">
                {text}
              </p>
            ))}
            {slugOwner && (
              <p className="text-sm text-danger" data-testid="project-slug-taken">
                {owner
                  ? t(
                      owner.location === 'trash'
                        ? 'content.slug.takenTrash'
                        : 'content.slug.takenActive',
                      {
                        slug: slugOwner.slug,
                        title: owner.title,
                      },
                    )
                  : t('content.failure.slugTaken')}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2" data-testid="project-cover">
          <span className="text-sm font-medium">{t('content.field.cover')}</span>
          {form.coverMediaId ? (
            <img
              src={`${imageBase}/api/public/media/${form.coverMediaId}.webp`}
              alt={t('content.cover.alt')}
              className="max-h-40 w-auto max-w-full rounded-md border border-border object-contain"
              data-testid="project-cover-image"
            />
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="project-cover-none">
              {t('content.cover.none')}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              variant="ghost"
              className="min-h-11"
              disabled={inTrash}
              data-testid="project-cover-choose"
              onClick={() => setDialog('cover')}
            >
              {t('content.cover.choose')}
            </Button>
            {form.coverMediaId && (
              <Button
                variant="ghost"
                className="min-h-11"
                disabled={inTrash}
                data-testid="project-cover-remove"
                onClick={() => change({ coverMediaId: null })}
              >
                {t('content.cover.remove')}
              </Button>
            )}
          </div>
        </div>

        <ProjectFactsFields
          facts={form.facts}
          onChange={changeFacts}
          disabled={inTrash}
          errors={factErrors}
        />

        <LanguageTabs
          testId="project-tabs"
          selected={lang}
          warnings={tabWarnings}
          onSelect={setLang}
        />
        <div
          role="tabpanel"
          id={tabPanelId('project-tabs')}
          aria-labelledby={tabLabelId('project-tabs', lang)}
          className="flex flex-col gap-4"
          data-testid="project-panel"
        >
          <TextField
            label={t('content.field.title')}
            value={form.title[lang]}
            onChange={(value) => setTitle(lang, value)}
            max={LIMITS.title}
            errors={errorsOf('title')}
            testId="project-title-input"
            disabled={inTrash}
            lang={lang}
          />
          <TextField
            label={t('content.field.summary')}
            value={form.summary[lang]}
            onChange={(value) => change({ summary: { ...form.summary, [lang]: value } })}
            max={LIMITS.projectSummary}
            multiline
            rows={3}
            errors={errorsOf('summary')}
            testId="project-summary-input"
            disabled={inTrash}
            lang={lang}
          />
          <MarkdownEditor
            config={config}
            api={api}
            lang={lang}
            label={t('content.field.body')}
            value={form.body[lang]}
            onChange={(value) => change({ body: { ...form.body, [lang]: value } })}
            saveIssues={issuesFor(issues, 'body', lang)}
            testId="project-body"
          />
          <ProductionSystemFields
            facts={form.facts}
            lang={lang}
            onChange={changeFacts}
            disabled={inTrash}
          />
          <CaseFields facts={form.facts} lang={lang} onChange={changeFacts} disabled={inTrash} />
          <ProjectShowcaseFields
            showcase={form.facts.showcase}
            lang={lang}
            onChange={(showcase) => changeFacts({ showcase })}
            disabled={inTrash}
            errorsOf={errorsOf}
            invalid={issues.some((issue) => issue.field.startsWith('showcase'))}
          />
          <ProjectFlowEditor
            flow={form.facts.flow}
            lang={lang}
            onChange={(flow) => changeFacts({ flow })}
            disabled={inTrash}
            invalid={issues.some((issue) => issue.field.startsWith('flowScenario'))}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="submit"
            className="min-h-11"
            disabled={displayed === 'saving' || inTrash || (stored !== null && !dirty)}
            data-testid="project-save"
          >
            {t('content.save.button')}
          </Button>
          {stored && !inTrash && (
            <>
              <Button
                variant="ghost"
                className="min-h-11"
                disabled={dirty}
                data-testid="project-publish"
                onClick={() => setDialog('publish')}
              >
                {t('content.row.publish')}
              </Button>
              <Button
                variant="ghost"
                className="min-h-11"
                disabled={dirty}
                data-testid="project-unpublish"
                onClick={() => setDialog('unpublish')}
              >
                {t('content.row.unpublish')}
              </Button>
              <Button
                variant="ghost"
                className="min-h-11 text-danger"
                data-testid="project-trash"
                onClick={() => setDialog('trash')}
              >
                {t('content.row.trash')}
              </Button>
            </>
          )}
          <SaveStatus state={displayed} onRetry={() => void save()} />
        </div>
        {stored && dirty && (
          <p className="text-xs text-muted-foreground" data-testid="project-publish-hint">
            {t('content.publish.saveFirst')}
          </p>
        )}
      </form>

      {dialog === 'cover' && (
        <MediaPickerDialog
          config={config}
          title={t('content.cover.pickerTitle')}
          onPick={(item) => {
            change({ coverMediaId: item.id });
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {(dialog === 'publish' || dialog === 'unpublish') && stored && (
        <PublishDialog
          mode={dialog}
          item={stored}
          busy={busy}
          failed={dialogError}
          onConfirm={(languages) => void publish(dialog, languages)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'trash' && stored && (
        <ConfirmDialog
          testId="trash-dialog"
          title={t('content.trash.dialogTitle')}
          body={t('content.trash.dialogBody', { title: heading })}
          confirmLabel={t('content.row.trash')}
          busy={busy}
          failed={dialogError}
          onConfirm={() => void trash()}
          onClose={() => setDialog(null)}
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

function fieldKey(field: string): 'title' | 'summary' | 'body' | 'slug' {
  return field === 'title' || field === 'summary' || field === 'body' ? field : 'slug';
}
