import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { pageOf } from '@/features/messages/MessagesScreen';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { clearDraft } from '@/lib/draftStorage';
import { cn } from '@/lib/cn';
import { ConfirmDialog } from './ConfirmDialog';
import type { ApiResult, Language, ProjectListItem, ProjectDto } from './contentApi';
import { draftKeyOf } from './draftKeys';
import { failureText } from './issueText';
import { isPublishedState } from './limits';
import { Pagination } from './Pagination';
import { ProjectRowMenu } from './ProjectRowMenu';
import { PublishDialog } from './PublishDialog';
import { TrashView } from './TrashView';
import { useContentApi } from './useContentApi';
import { useLoaded } from './useLoaded';

type Dialog =
  | { kind: 'publish' | 'unpublish'; item: ProjectListItem }
  | { kind: 'trash' | 'erase'; item: ProjectListItem };

const stateText = isPublishedState;

/** The publish dialog of a row: the project is read first, because the list does not hold its text. */
function RowPublishDialog({
  config,
  mode,
  item,
  onDone,
  onClose,
}: {
  config: RuntimeConfig;
  mode: 'publish' | 'unpublish';
  item: ProjectListItem;
  onDone: (result: ApiResult<unknown>) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const api = useContentApi(config);
  const loaded = useLoaded<ProjectDto>(() => api.getProject(item.id), item.id);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  if (loaded.result?.kind !== 'ok') {
    // A small dialog-less notice would lose the focus, so the loading and failing states keep the frame of the dialog.
    return (
      <ConfirmDialog
        testId="publish-load"
        title={t(mode === 'publish' ? 'content.publish.title' : 'content.unpublish.title')}
        body={loaded.result === null ? t('common.loading') : t('content.failure.generic')}
        confirmLabel={t('common.retry')}
        busy={loaded.result === null}
        onConfirm={loaded.reload}
        onClose={onClose}
      />
    );
  }

  const project = loaded.result.data;

  async function confirm(languages: Language[]) {
    setBusy(true);
    setFailed(null);
    const result =
      mode === 'publish'
        ? await api.publishProject(project.id, project.version, languages)
        : await api.unpublishProject(project.id, project.version, languages);
    setBusy(false);
    if (result.kind === 'ok') {
      onDone(result);
    } else if (result.kind === 'unauthenticated') {
      onClose();
    } else if (result.kind === 'invalid') {
      setFailed(t('content.publish.invalid'));
    } else {
      onDone(result);
    }
  }

  return (
    <PublishDialog
      mode={mode}
      item={project}
      busy={busy}
      failed={failed}
      onConfirm={(languages) => void confirm(languages)}
      onClose={onClose}
    />
  );
}

/** The title in the language of the admin; the other language, then the slug, when it has none. */
export function titleOfProject(
  item: { title: string; slug: string; titleVi?: string | null; titleEn?: string | null },
  lang: 'vi' | 'en',
): string {
  const [first, second] =
    lang === 'vi' ? [item.titleVi, item.titleEn] : [item.titleEn, item.titleVi];
  return first?.trim() || second?.trim() || item.title || item.slug;
}

/**
 * The projects (BR13.1, BR13.2): the list of 20 rows per page with the state of each language, the Trash tab, and the
 * actions of a row. The tab and the page live in the address, so a reload and the Back button keep the place.
 */
export function ProjectListPage({ config }: { config: RuntimeConfig }) {
  const { t, lang } = useI18n();
  const titleOf = (item: Parameters<typeof titleOfProject>[0]) => titleOfProject(item, lang);
  const toast = useToast();
  const api = useContentApi(config);
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const trash = search.get('tab') === 'trash';
  const page = pageOf(search.get('page'));
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const loaded = useLoaded(
    () => api.listProjects(page, trash),
    `${trash ? 'trash' : 'active'}:${page}`,
  );

  const data = loaded.result?.kind === 'ok' ? loaded.result.data : null;
  const loadFailed = loaded.result !== null && loaded.result.kind !== 'ok';

  function go(next: { tab?: 'trash'; page?: number }) {
    const params: Record<string, string> = {};
    if (next.tab) params.tab = next.tab;
    if (next.page && next.page > 1) params.page = String(next.page);
    setSearch(params);
  }

  function closeDialog() {
    setDialog(null);
    setFailed(null);
  }

  function finish(result: ApiResult<unknown>, done: string) {
    if (result.kind === 'ok') {
      toast.show(done);
    } else if (result.kind !== 'unauthenticated') {
      toast.show(failureText(t, result), { persistent: true });
    }
    loaded.reload();
    heading.current?.focus();
  }

  async function trashProject(item: ProjectListItem) {
    setBusyId(item.id);
    setFailed(null);
    const result = await api.trashProject(item.id, item.version);
    setBusyId(null);
    if (
      result.kind === 'ok' ||
      result.kind === 'conflict' ||
      result.kind === 'state' ||
      result.kind === 'not-found'
    ) {
      setDialog(null);
      finish(result, t('content.toast.trashed', { title: titleOf(item) }));
    } else if (result.kind !== 'unauthenticated') {
      setFailed(failureText(t, result));
    }
  }

  async function restore(item: ProjectListItem) {
    setBusyId(item.id);
    const result = await api.restoreProject(item.id, item.version);
    setBusyId(null);
    finish(result, t('content.toast.restored', { title: titleOf(item) }));
  }

  async function erase(item: ProjectListItem) {
    setBusyId(item.id);
    setFailed(null);
    const result = await api.eraseProject(item.id, item.version);
    setBusyId(null);
    if (result.kind === 'ok') {
      // The unsaved text of a project that is gone is gone too (BR11.2).
      clearDraft(draftKeyOf('project', item.id));
      setDialog(null);
      finish(result, t('content.toast.erased', { title: titleOf(item) }));
    } else if (
      result.kind === 'conflict' ||
      result.kind === 'state' ||
      result.kind === 'not-found'
    ) {
      setDialog(null);
      finish(result, '');
    } else if (result.kind !== 'unauthenticated') {
      setFailed(failureText(t, result));
    }
  }

  return (
    <section
      aria-labelledby="projects-heading"
      className="flex flex-col gap-4"
      data-testid="projects-page"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1
          id="projects-heading"
          ref={heading}
          tabIndex={-1}
          className="text-xl font-semibold focus:outline-none"
        >
          {t('content.projects.title')}
        </h1>
        <Link
          to="/projects/new"
          className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          data-testid="project-new"
        >
          {t('content.projects.new')}
        </Link>
      </div>

      <div
        role="tablist"
        aria-label={t('content.projects.tabs')}
        className="flex gap-1 border-b border-border"
      >
        {([false, true] as const).map((isTrash) => (
          <button
            key={String(isTrash)}
            type="button"
            role="tab"
            aria-selected={trash === isTrash}
            tabIndex={trash === isTrash ? 0 : -1}
            data-testid={isTrash ? 'tab-trash' : 'tab-projects'}
            className={cn(
              'min-h-11 border-b-2 px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              trash === isTrash
                ? 'border-primary font-semibold'
                : 'border-transparent hover:bg-muted',
            )}
            onClick={() => go(isTrash ? { tab: 'trash' } : {})}
          >
            {t(isTrash ? 'content.projects.trash' : 'content.projects.tab')}
          </button>
        ))}
      </div>

      {loaded.result === null && (
        <p role="status" data-testid="projects-loading">
          {t('common.loading')}
        </p>
      )}
      {loadFailed && (
        <div role="alert" data-testid="projects-failed">
          <p className="text-danger">{t('content.list.loadFailed')}</p>
          <Button
            variant="ghost"
            className="mt-2 min-h-11"
            data-testid="projects-retry"
            onClick={loaded.reload}
          >
            {t('common.retry')}
          </Button>
        </div>
      )}
      {data && data.items.length === 0 && (
        <div data-testid="projects-empty">
          <p className="text-sm text-muted-foreground">
            {t(trash ? 'content.trash.empty' : 'content.projects.empty')}
          </p>
        </div>
      )}
      {data && data.items.length > 0 && !trash && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" data-testid="projects-table">
            <caption className="sr-only">{t('content.projects.caption')}</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="p-2">
                  {t('content.col.title')}
                </th>
                <th scope="col" className="p-2">
                  {t('content.col.slug')}
                </th>
                <th scope="col" className="p-2">
                  {t('content.lang.en')}
                </th>
                <th scope="col" className="p-2">
                  {t('content.lang.vi')}
                </th>
                <th scope="col" className="p-2">
                  <span className="sr-only">{t('content.row.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.id} className="border-b border-border" data-testid="project-row">
                  <td className="break-words p-2">
                    <Link
                      to={`/projects/${item.id}`}
                      className="font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                      data-testid="project-title"
                    >
                      {titleOf(item)}
                    </Link>
                  </td>
                  <td className="break-all p-2 text-muted-foreground" data-testid="project-slug">
                    {item.slug}
                  </td>
                  <td className="p-2" data-testid="project-en">
                    {t(
                      stateText(item.publication.en)
                        ? 'content.state.published'
                        : 'content.state.draft',
                    )}
                  </td>
                  <td className="p-2" data-testid="project-vi">
                    {t(
                      stateText(item.publication.vi)
                        ? 'content.state.published'
                        : 'content.state.draft',
                    )}
                  </td>
                  <td className="p-2">
                    <div className="flex justify-end">
                      <ProjectRowMenu
                        title={titleOf(item)}
                        actions={[
                          {
                            key: 'edit',
                            label: t('content.row.edit'),
                            onSelect: () => void navigate(`/projects/${item.id}`),
                          },
                          {
                            key: 'publish',
                            label: t('content.row.publish'),
                            onSelect: () => setDialog({ kind: 'publish', item }),
                          },
                          {
                            key: 'unpublish',
                            label: t('content.row.unpublish'),
                            onSelect: () => setDialog({ kind: 'unpublish', item }),
                          },
                          {
                            key: 'trash',
                            label: t('content.row.trash'),
                            onSelect: () => setDialog({ kind: 'trash', item }),
                          },
                        ]}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.items.length > 0 && trash && (
        <TrashView
          items={data.items}
          busyId={busyId}
          onRestore={(item) => void restore(item)}
          onErase={(item) => setDialog({ kind: 'erase', item })}
        />
      )}
      {data && data.total > 0 && (
        <Pagination
          testId="projects-pager"
          page={Number(data.page)}
          pageSize={Number(data.pageSize)}
          total={Number(data.total)}
          onPage={(next) => go({ tab: trash ? 'trash' : undefined, page: next })}
        />
      )}

      {(dialog?.kind === 'publish' || dialog?.kind === 'unpublish') && (
        <RowPublishDialog
          config={config}
          mode={dialog.kind}
          item={dialog.item}
          onDone={(result) => {
            setDialog(null);
            finish(result, t('content.toast.published'));
          }}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'trash' && (
        <ConfirmDialog
          testId="trash-dialog"
          title={t('content.trash.dialogTitle')}
          body={t('content.trash.dialogBody', { title: titleOf(dialog.item) })}
          confirmLabel={t('content.row.trash')}
          busy={busyId === dialog.item.id}
          failed={failed}
          onConfirm={() => void trashProject(dialog.item)}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'erase' && (
        <ConfirmDialog
          testId="erase-dialog"
          title={t('content.erase.title')}
          body={t('content.erase.projectBody', { title: titleOf(dialog.item) })}
          warning={t('content.erase.warning')}
          confirmLabel={t('content.trash.erase')}
          busy={busyId === dialog.item.id}
          failed={failed}
          onConfirm={() => void erase(dialog.item)}
          onClose={closeDialog}
        />
      )}
    </section>
  );
}
