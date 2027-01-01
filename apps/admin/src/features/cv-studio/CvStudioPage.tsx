import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { ApiResult, Language } from '@/features/content/contentApi';
import { useLoaded } from '@/features/content/useLoaded';
import { ModalDialog } from '@/features/media/ModalDialog';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';
import type { RuntimeConfig } from '@/lib/config';
import { ColourPanel, usePalettes } from './ColourPanel';
import type { CvLayout, CvLayoutState, CvTemplate } from './cvApi';
import { COLOURS, keepDraft, keptDraft, localIssues, sameColours, sameLayout } from './cvModel';
import type { ColourName } from './cvModel';
import { LayoutPanel } from './LayoutPanel';
import { PreviewPane } from './PreviewPane';
import { useCvApi } from './useCvApi';
import { usePaletteName } from './usePaletteName';

const LANGUAGES: readonly Language[] = ['en', 'vi'];
const OUTLINE = 'min-h-11 border border-border';

type Status =
  | 'idle'
  | 'saving'
  | 'saved'
  | 'publishing'
  | 'published'
  | 'restoring'
  | 'restored'
  | 'making'
  | 'invalid'
  | 'conflict'
  | 'busy'
  | 'unavailable'
  | 'limited'
  | 'session'
  | 'failed';

const STATUS_TEXT: Record<Exclude<Status, 'idle'>, MessageKey> = {
  saving: 'cv.status.saving',
  saved: 'cv.status.saved',
  publishing: 'cv.status.publishing',
  published: 'cv.status.published',
  restoring: 'cv.status.restoring',
  restored: 'cv.status.restored',
  making: 'cv.status.making',
  invalid: 'cv.status.invalid',
  conflict: 'cv.status.conflict',
  busy: 'cv.status.busy',
  unavailable: 'cv.status.unavailable',
  limited: 'cv.status.limited',
  session: 'cv.status.session',
  failed: 'cv.status.failed',
};

const PROBLEMS: ReadonlySet<Status> = new Set<Status>([
  'invalid',
  'conflict',
  'busy',
  'unavailable',
  'limited',
  'session',
  'failed',
]);

const WORKING: ReadonlySet<Status> = new Set<Status>([
  'saving',
  'publishing',
  'restoring',
  'making',
]);

const isState = (value: unknown): value is CvLayoutState =>
  typeof value === 'object' && value !== null && 'draft' in value && 'presets' in value;

function download(base64: string, fileName: string): void {
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** What was typed and not saved, per language; kept while the page is open even when the browser keeps nothing. */
type Kept = Map<Language, { version: number; layout: CvLayout }>;

/** CV Studio (U12): the template, sections, projects and colours of the CV PDF of each language, with its preview. */
export function CvStudioPage({ config }: { config: RuntimeConfig }) {
  const { t } = useI18n();
  const [language, setLanguage] = useState<Language>('en');
  const [kept] = useState<Kept>(() => new Map());

  return (
    <div
      className="@container flex min-w-0 flex-col gap-4 max-md:pb-24"
      data-wide
      data-testid="cv-page"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{t('cv.title')}</h1>
        <div className="flex gap-1" role="group" aria-label={t('cv.language.legend')}>
          {LANGUAGES.map((lang) => (
            <Button
              key={lang}
              type="button"
              variant={language === lang ? 'primary' : 'ghost'}
              className={OUTLINE}
              aria-pressed={language === lang}
              data-testid={`cv-language-${lang}`}
              onClick={() => setLanguage(lang)}
            >
              {t(`cv.language.${lang}`)}
            </Button>
          ))}
        </div>
      </div>
      <p className="m-0 text-sm text-muted-foreground">{t('cv.hint')}</p>
      <CvLoader key={language} config={config} language={language} kept={kept} />
    </div>
  );
}

interface EditorProps {
  config: RuntimeConfig;
  language: Language;
  kept: Kept;
}

function CvLoader(props: EditorProps) {
  const { t } = useI18n();
  const api = useCvApi(props.config);
  const loaded = useLoaded<CvLayoutState>(() => api.get(props.language), `cv-${props.language}`);

  if (loaded.result === null) {
    return (
      <p role="status" data-testid="cv-loading">
        {t('cv.loading')}
      </p>
    );
  }
  if (loaded.result.kind !== 'ok') {
    return (
      <section className="flex flex-col gap-3" data-testid="cv-failed">
        <p role="alert" className="text-danger">
          {t('cv.loadFailed')}
        </p>
        <div>
          <Button className="min-h-11" data-testid="cv-retry" onClick={loaded.reload}>
            {t('common.retry')}
          </Button>
        </div>
      </section>
    );
  }
  return <CvEditor {...props} initial={loaded.result.data} />;
}

function CvEditor({ config, language, kept, initial }: EditorProps & { initial: CvLayoutState }) {
  const { t, lang } = useI18n();
  const api = useCvApi(config);
  const paletteName = usePaletteName();
  const { palettes, failed: palettesFailed, reload: reloadPalettes } = usePalettes(config);
  const [stored, setStored] = useState(initial);
  const [draft, setDraft] = useState<CvLayout>(() => {
    const mine = kept.get(language);
    return (
      (mine?.version === initial.version ? mine.layout : keptDraft(language, initial.version)) ??
      initial.draft
    );
  });
  const [status, setStatus] = useState<Status>('idle');
  const [refused, setRefused] = useState<{ field: string; code: string }[]>([]);
  const [newer, setNewer] = useState<CvLayoutState | null>(null);
  const [asking, setAsking] = useState<'publish' | 'restore' | null>(null);
  const [nextTemplate, setNextTemplate] = useState<CvTemplate | null>(null);
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const working = useRef(false);

  const dirty = !sameLayout(draft, stored.draft);
  const local = localIssues(draft);
  const issues = [...new Set([...local, ...refused.map((error) => error.field)])];
  const wrong = new Set<ColourName>(COLOURS.filter((name) => issues.includes(`colors.${name}`)));
  const otherIssues = issues.filter(
    (field) => !field.startsWith('colors.') && field !== 'projectIds',
  );
  const projectError = issues.includes('projectIds')
    ? t(
        refused.some((error) => error.code === 'not_public')
          ? 'cv.issue.notPublic'
          : 'cv.issue.projects',
      )
    : null;

  useEffect(() => {
    const unsaved = dirty ? { version: stored.version, layout: draft } : undefined;
    if (unsaved) {
      kept.set(language, unsaved);
    } else {
      kept.delete(language);
    }
    keepDraft(language, stored.version, unsaved?.layout ?? null);
    if (!dirty) {
      return undefined;
    }
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, draft, stored.version, language, kept]);

  function change(next: CvLayout) {
    setDraft(next);
    setRefused([]);
    setStatus('idle');
  }

  const presetColours = (template: CvTemplate) =>
    stored.presets.find((preset) => preset.template === template)?.colors ?? draft.colors;

  /** Colours of the template follow the template; chosen ones are asked about. */
  function chooseTemplate(template: CvTemplate) {
    if (sameColours(draft.colors, presetColours(draft.template))) {
      change({ ...draft, template, colors: presetColours(template) });
    } else {
      setNextTemplate(template);
    }
  }

  function takeTemplate(colors: CvLayout['colors']) {
    change({ ...draft, template: nextTemplate!, colors });
    setNextTemplate(null);
  }

  /** What a call that did not work says. */
  function fail(result: { kind: string }) {
    const known: Record<string, Status> = {
      busy: 'busy',
      unavailable: 'unavailable',
      'rate-limited': 'limited',
      unauthenticated: 'session',
    };
    setStatus(known[result.kind] ?? 'failed');
  }

  /** `sent` is the draft the call was about; what was typed since stays on the screen, unsaved. */
  function settle(
    result: ApiResult<CvLayoutState>,
    done: 'saved' | 'published' | 'restored',
    sent: CvLayout,
  ) {
    if (result.kind === 'ok' && isState(result.data)) {
      const answered = result.data;
      setStored(answered);
      // A restore changes what is public only; what is being edited stays.
      if (done !== 'restored') {
        setDraft((current) => (sameLayout(current, sent) ? answered.draft : current));
      }
      // An edit made meanwhile has set the state back to idle, and stays so.
      setStatus((current) => (current === 'idle' ? current : done));
    } else if (result.kind === 'invalid') {
      setRefused(result.errors);
      setStatus('invalid');
    } else if (result.kind === 'conflict') {
      setNewer(isState(result.current) ? result.current : null);
      setStatus('conflict');
    } else {
      fail(result);
    }
  }

  /** One call at a time: a second click while one runs does nothing. */
  async function run(doing: Status, action: () => Promise<void>) {
    if (working.current) {
      return;
    }
    working.current = true;
    setStatus(doing);
    setRefused([]);
    await action();
    working.current = false;
  }

  const save = () =>
    run('saving', async () =>
      settle(await api.save(language, stored.version, draft), 'saved', draft),
    );

  const publish = () =>
    run('publishing', async () => {
      const result = await api.publish(language, stored.version, stored.publishedVersion);
      setAsking(null);
      settle(result, 'published', draft);
    });

  const restore = () =>
    run('restoring', async () => {
      const result = await api.restore(language, stored.publishedVersion);
      setAsking(null);
      settle(result, 'restored', draft);
    });

  const makePdf = () =>
    run('making', async () => {
      const result = await api.preview(language, draft);
      if (result.kind === 'ok') {
        download(result.data.pdf, `cv-preview-${language}.pdf`);
        setStatus('idle');
      } else if (result.kind === 'invalid') {
        setRefused(result.errors);
        setStatus('invalid');
      } else {
        fail(result);
      }
    });

  const busy = WORKING.has(status);
  const problem = PROBLEMS.has(status);
  const stateText =
    status !== 'idle'
      ? t(STATUS_TEXT[status])
      : issues.length > 0
        ? t('cv.status.errors', { count: String(issues.length) })
        : t(dirty ? 'cv.status.dirty' : 'cv.status.clean');

  const templateName = (template: CvTemplate) => t(`cv.template.${template}`);
  const live = stored.published
    ? `${templateName(stored.published.template)} · ${
        stored.publishedAt
          ? new Intl.DateTimeFormat(lang, { dateStyle: 'short', timeStyle: 'short' }).format(
              new Date(stored.publishedAt),
            )
          : ''
      }`
    : t('cv.live.default');
  const colourSet = palettes?.find((item) => sameColours(item.colors, draft.colors));
  const summary: [MessageKey, string][] = [
    ['cv.summary.language', t(`cv.language.${language}`)],
    ['cv.summary.template', templateName(draft.template)],
    ['cv.summary.colours', colourSet ? paletteName(colourSet) : t('cv.summary.custom')],
    [
      'cv.summary.projects',
      draft.projectMode === 'auto'
        ? t('cv.projects.auto')
        : t('cv.summary.chosen', { count: String(draft.projectIds.length) }),
    ],
    ['cv.summary.freelance', t(draft.includeFreelance ? 'cv.summary.yes' : 'cv.summary.no')],
    ['cv.summary.replaces', live],
  ];

  const column = (name: 'edit' | 'preview') => (tab === name ? '' : 'max-md:hidden');

  return (
    // Not a form: the colour sets have forms of their own, and a form cannot hold another.
    <div className="flex min-w-0 flex-col gap-4" aria-busy={busy} data-testid="cv-form">
      <div
        className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3"
        role="toolbar"
        aria-label={t('cv.actions')}
      >
        <p
          role={problem ? 'alert' : 'status'}
          className={`m-0 text-sm ${problem || issues.length > 0 ? 'text-danger' : 'text-muted-foreground'}`}
          data-testid="cv-status"
          data-state={status === 'idle' && dirty ? 'dirty' : status}
        >
          {stateText}
        </p>
        <p className="m-0 flex-1 text-sm text-muted-foreground" data-testid="cv-live">
          {t('cv.live', { what: live })}
        </p>
        <Button
          type="button"
          variant="ghost"
          className={OUTLINE}
          disabled={busy || !stored.canRestore}
          data-testid="cv-restore"
          onClick={() => setAsking('restore')}
        >
          {t('cv.restore')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className={OUTLINE}
          disabled={busy || local.length > 0}
          data-testid="cv-download"
          onClick={() => void makePdf()}
        >
          {t('cv.download')}
        </Button>
        <div className="flex gap-2 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:border-t max-md:border-border max-md:bg-card max-md:p-3">
          <Button
            type="button"
            variant="ghost"
            className={`${OUTLINE} max-md:flex-1`}
            disabled={busy || !dirty || issues.length > 0}
            data-testid="cv-save"
            onClick={() => void save()}
          >
            {t('cv.save')}
          </Button>
          <Button
            type="button"
            className="min-h-11 max-md:flex-1"
            // Only a saved draft can be published, so what goes public is what is on the screen.
            disabled={busy || dirty || stored.version === 0 || issues.length > 0}
            data-testid="cv-publish"
            onClick={() => setAsking('publish')}
          >
            {t('cv.publish')}
          </Button>
        </div>
      </div>

      {otherIssues.length > 0 && (
        <p role="alert" className="text-sm text-danger" data-testid="cv-error-other">
          {t('cv.issue.other', { fields: otherIssues.join(', ') })}
        </p>
      )}
      {status === 'conflict' && newer && (
        <div>
          <Button
            type="button"
            variant="ghost"
            className={OUTLINE}
            data-testid="cv-reload"
            onClick={() => {
              setStored(newer);
              setDraft(newer.draft);
              setNewer(null);
              setStatus('idle');
            }}
          >
            {t('cv.conflict.reload')}
          </Button>
        </div>
      )}

      <div className="flex gap-1 md:hidden" role="group" aria-label={t('cv.tabs')}>
        {(['edit', 'preview'] as const).map((name) => (
          <Button
            key={name}
            type="button"
            variant={tab === name ? 'primary' : 'ghost'}
            className={`${OUTLINE} flex-1`}
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
          >
            {t(`cv.tab.${name}`)}
          </Button>
        ))}
      </div>

      <div className="grid min-w-0 items-start gap-4 @2xl:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)] @5xl:grid-cols-[minmax(18rem,22rem)_minmax(0,1fr)_minmax(17rem,20rem)]">
        <div className={`min-w-0 @2xl:col-start-1 @2xl:row-start-1 ${column('edit')}`}>
          <LayoutPanel
            layout={draft}
            projects={stored.projects}
            projectError={projectError}
            onTemplate={chooseTemplate}
            onChange={change}
          />
        </div>
        <div
          className={`min-w-0 @2xl:col-start-2 @2xl:row-span-2 @2xl:row-start-1 @5xl:row-span-1 ${column('preview')}`}
        >
          <PreviewPane
            config={config}
            language={language}
            layout={draft}
            valid={local.length === 0}
          />
        </div>
        <div
          className={`min-w-0 @2xl:col-start-1 @2xl:row-start-2 @5xl:col-start-3 @5xl:row-start-1 ${column('edit')}`}
        >
          <ColourPanel
            config={config}
            colors={draft.colors}
            wrong={wrong}
            palettes={palettes}
            failed={palettesFailed}
            onReload={reloadPalettes}
            onColours={(colors) => change({ ...draft, colors })}
          />
        </div>
      </div>

      {nextTemplate && (
        <ModalDialog
          titleId="cv-template-dialog-title"
          title={t('cv.templateDialog.title')}
          testId="cv-template-dialog"
          onClose={() => setNextTemplate(null)}
        >
          <p className="mt-2 text-sm">{t('cv.templateDialog.body')}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className={OUTLINE}
              data-autofocus
              data-testid="cv-template-dialog-keep"
              onClick={() => takeTemplate(draft.colors)}
            >
              {t('cv.templateDialog.keep')}
            </Button>
            <Button
              type="button"
              className="min-h-11"
              data-testid="cv-template-dialog-reset"
              onClick={() => takeTemplate(presetColours(nextTemplate))}
            >
              {t('cv.templateDialog.reset')}
            </Button>
          </div>
        </ModalDialog>
      )}

      {asking && (
        <ModalDialog
          titleId={`cv-${asking}-dialog-title`}
          title={t(`cv.${asking}Dialog.title`)}
          testId={`cv-${asking}-dialog`}
          role="alertdialog"
          busy={busy}
          onClose={() => setAsking(null)}
        >
          <p className="mt-2 text-sm">
            {t(`cv.${asking}Dialog.body`, { language: t(`cv.language.${language}`) })}
          </p>
          {asking === 'publish' && (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              {summary.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted-foreground">{t(label)}</dt>
                  <dd className="m-0">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              disabled={busy}
              data-autofocus
              data-testid={`cv-${asking}-dialog-cancel`}
              onClick={() => setAsking(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              className="min-h-11"
              disabled={busy}
              data-testid={`cv-${asking}-dialog-confirm`}
              onClick={() => void (asking === 'publish' ? publish() : restore())}
            >
              {t(asking === 'publish' ? 'cv.publish' : 'cv.restore')}
            </Button>
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
