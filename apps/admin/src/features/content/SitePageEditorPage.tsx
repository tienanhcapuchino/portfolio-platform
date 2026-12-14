import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { ConflictDialog } from './ConflictDialog';
import type { ConflictRow } from './ConflictDialog';
import type { FieldIssue, Language, SitePageDto, SitePageRequest } from './contentApi';
import { DraftRestoreBanner } from './DraftRestoreBanner';
import { draftKeyOf } from './draftKeys';
import { formatDate } from './format';
import { issueText, issuesFor, languagesWithIssues } from './issueText';
import { LanguageTabs, tabLabelId, tabPanelId } from './LanguageTabs';
import { isBlank, isPublishedState, LANGUAGES, LIMITS, localizedBody, localizedOf } from './limits';
import { MarkdownEditor } from './MarkdownEditor';
import { PublishDialog } from './PublishDialog';
import { SaveStatus } from './SaveStatus';
import type { SaveState } from './SaveStatus';
import { TextField } from './TextField';
import { useContentApi } from './useContentApi';
import { useDraftBackup } from './useDraftBackup';
import { useLoaded } from './useLoaded';

type L = { vi: string; en: string };
interface Form {
  title: L;
  body: L;
}

const formOf = (page: SitePageDto): Form => ({
  title: localizedOf(page.title),
  body: localizedOf(page.body),
});

const fieldsOf = (form: Form): Record<string, string> => ({
  'title.vi': form.title.vi,
  'title.en': form.title.en,
  'body.vi': form.body.vi,
  'body.en': form.body.en,
});

const formFrom = (fields: Record<string, string>, base: Form): Form => ({
  title: { vi: fields['title.vi'] ?? base.title.vi, en: fields['title.en'] ?? base.title.en },
  body: { vi: fields['body.vi'] ?? base.body.vi, en: fields['body.en'] ?? base.body.en },
});

const same = (a: Form, b: Form) => JSON.stringify(a) === JSON.stringify(b);

const isPage = (value: unknown): value is SitePageDto =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as SitePageDto).version === 'number' &&
  typeof (value as SitePageDto).id === 'string';

/** One policy page (BR8.2): title and text in two languages, the slug shown and never editable, publish by language. */
export function SitePageEditorPage({ config }: { config: RuntimeConfig }) {
  const { id = '' } = useParams();
  const { t } = useI18n();
  const api = useContentApi(config);
  const loaded = useLoaded<SitePageDto>(() => api.getPage(id), id);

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
        <h1 className="text-xl font-semibold">{t('content.pages.title')}</h1>
        <p role="alert" className="text-danger">
          {t(
            loaded.result.kind === 'not-found'
              ? 'content.failure.pageGone'
              : 'content.editor.loadFailed',
          )}
        </p>
        <div className="flex gap-2">
          {loaded.result.kind !== 'not-found' && (
            <Button className="min-h-11" data-testid="editor-retry" onClick={loaded.reload}>
              {t('common.retry')}
            </Button>
          )}
          <Link to="/pages" className="inline-flex min-h-11 items-center underline">
            {t('content.pages.back')}
          </Link>
        </div>
      </section>
    );
  }
  return (
    <SitePageEditor key={loaded.result.data.id} config={config} initial={loaded.result.data} />
  );
}

function SitePageEditor({ config, initial }: { config: RuntimeConfig; initial: SitePageDto }) {
  const { t, lang: adminLang } = useI18n();
  const toast = useToast();
  const api = useContentApi(config);
  const navigate = useNavigate();
  const [stored, setStored] = useState<SitePageDto>(initial);
  const [form, setForm] = useState<Form>(() => formOf(initial));
  const [lang, setLang] = useState<Language>('en');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const [conflict, setConflict] = useState<{
    rows: ConflictRow[];
    current: SitePageDto | null;
  } | null>(null);
  const [dialog, setDialog] = useState<'publish' | 'unpublish' | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const backup = useDraftBackup(draftKeyOf('page', stored.id));
  const base = formOf(stored);
  const dirty = !same(form, base);
  const { save: keepText } = backup;

  useEffect(() => {
    if (dirty) {
      keepText(stored.version, fieldsOf(form));
    }
  }, [dirty, form, stored.version, keepText]);

  const offer =
    backup.saved !== null && !same(formFrom(backup.saved.fields, base), form) ? backup.saved : null;

  function change(next: Partial<Form>) {
    setForm((current) => ({ ...current, ...next }));
    setStatus('idle');
  }

  const rowsFor = (mine: Form, theirs: Form): ConflictRow[] =>
    LANGUAGES.flatMap((which) => {
      const name = t(which === 'en' ? 'content.lang.en' : 'content.lang.vi');
      return [
        {
          id: `title-${which}`,
          label: `${t('content.field.title')} (${name})`,
          mine: mine.title[which],
          theirs: theirs.title[which],
        },
        {
          id: `body-${which}`,
          label: `${t('content.field.body')} (${name})`,
          mine: mine.body[which],
          theirs: theirs.body[which],
        },
      ];
    });

  function openConflict(current: unknown, mine: Form) {
    const theirs = isPage(current) ? current : null;
    setConflict({ rows: rowsFor(mine, theirs ? formOf(theirs) : base), current: theirs });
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
      void api.getPage(stored.id).then((result) => {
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
    setStatus('saving');
    setIssues([]);
    setBanner(null);
    const request: SitePageRequest = {
      title: localizedBody(form.title),
      body: localizedBody(form.body),
    };
    const result = await api.updatePage(stored.id, stored.version, request);
    switch (result.kind) {
      case 'ok':
        backup.clear();
        setStored(result.data);
        setForm(formOf(result.data));
        setStatus('saved');
        break;
      case 'conflict':
        openConflict(result.current, form);
        break;
      case 'not-found':
        toast.show(t('content.failure.pageGone'), { persistent: true });
        void navigate('/pages');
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

  async function publish(mode: 'publish' | 'unpublish', languages: Language[]) {
    setBusy(true);
    setDialogError(null);
    const result =
      mode === 'publish'
        ? await api.publishPage(stored.id, stored.version, languages)
        : await api.unpublishPage(stored.id, stored.version, languages);
    setBusy(false);
    if (result.kind === 'ok') {
      setDialog(null);
      if (result.data.item) setStored(result.data.item);
      toast.show(
        result.data.warnings.includes('missing_translation')
          ? t('content.toast.publishedPartial')
          : t(mode === 'publish' ? 'content.toast.published' : 'content.toast.unpublished'),
      );
    } else if (result.kind === 'conflict') {
      setDialog(null);
      openConflict(result.current, form);
    } else if (result.kind === 'invalid') {
      setDialogError(result.errors.map((issue) => issueText(t, issue)).join(' · '));
    } else if (result.kind !== 'unauthenticated') {
      setDialogError(t('content.failure.generic'));
    }
  }

  const tabWarnings = useMemo(() => {
    const warn = new Set<Language>(languagesWithIssues(issues));
    for (const which of LANGUAGES) {
      const parts = [form.title[which], form.body[which]];
      if (parts.some((part) => !isBlank(part)) && parts.some((part) => isBlank(part)))
        warn.add(which);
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
  const heading = stored.title.en ?? stored.title.vi ?? stored.slug;

  return (
    <section
      aria-labelledby="editor-heading"
      className="flex flex-col gap-4"
      data-testid="page-editor"
    >
      <Link
        to="/pages"
        className="inline-flex min-h-11 items-center text-sm underline"
        data-testid="editor-back"
      >
        {t('content.pages.back')}
      </Link>
      <h1 id="editor-heading" className="break-words text-xl font-semibold">
        {heading}
      </h1>
      {offer && (
        <DraftRestoreBanner draft={offer} onRestore={restoreDraft} onDiscard={backup.clear} />
      )}
      {banner && (
        <p role="alert" className="text-sm text-danger" data-testid="editor-banner">
          {banner}
        </p>
      )}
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

      <form className="flex flex-col gap-4" noValidate onSubmit={(event) => void save(event)}>
        <div className="flex flex-col gap-1">
          <Label htmlFor="page-slug">{t('content.field.slug')}</Label>
          <Input
            id="page-slug"
            value={stored.slug}
            readOnly
            aria-describedby="page-slug-hint"
            data-testid="page-slug-input"
          />
          <p id="page-slug-hint" className="text-xs text-muted-foreground">
            {t('content.slug.pageFixed')}
          </p>
        </div>
        <LanguageTabs
          testId="page-tabs"
          selected={lang}
          warnings={tabWarnings}
          onSelect={setLang}
        />
        <div
          role="tabpanel"
          id={tabPanelId('page-tabs')}
          aria-labelledby={tabLabelId('page-tabs', lang)}
          className="flex flex-col gap-4"
          data-testid="page-panel"
        >
          <TextField
            label={t('content.field.title')}
            value={form.title[lang]}
            onChange={(value) => change({ title: { ...form.title, [lang]: value } })}
            max={LIMITS.title}
            errors={errorsOf('title')}
            testId="page-title-input"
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
            testId="page-body"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="submit"
            className="min-h-11"
            disabled={displayed === 'saving' || !dirty}
            data-testid="page-save"
          >
            {t('content.save.button')}
          </Button>
          <Button
            variant="ghost"
            className="min-h-11"
            disabled={dirty}
            data-testid="page-publish"
            onClick={() => setDialog('publish')}
          >
            {t('content.row.publish')}
          </Button>
          <Button
            variant="ghost"
            className="min-h-11"
            disabled={dirty}
            data-testid="page-unpublish"
            onClick={() => setDialog('unpublish')}
          >
            {t('content.row.unpublish')}
          </Button>
          <SaveStatus state={displayed} onRetry={() => void save()} />
        </div>
        {dirty && (
          <p className="text-xs text-muted-foreground" data-testid="page-publish-hint">
            {t('content.publish.saveFirst')}
          </p>
        )}
      </form>

      {dialog && (
        <PublishDialog
          mode={dialog}
          item={stored}
          busy={busy}
          failed={dialogError}
          onConfirm={(languages) => void publish(dialog, languages)}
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
