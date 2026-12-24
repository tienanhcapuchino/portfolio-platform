import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { pageOf } from '@/features/messages/MessagesScreen';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { clearDraft } from '@/lib/draftStorage';
import { ConfirmDialog } from './ConfirmDialog';
import type { SkillDto } from './contentApi';
import { draftKeyOf } from './draftKeys';
import { failureText } from './issueText';
import { Pagination } from './Pagination';
import { SkillEditorDialog } from './SkillEditorDialog';
import { useContentApi } from './useContentApi';
import { useLoaded } from './useLoaded';

type Dialog = { kind: 'edit'; item: SkillDto | null } | { kind: 'delete'; item: SkillDto };

/** The skills (BR7): 20 to a page with the total, created and edited in a dialog, deleted after a question. */
export function SkillListPage({ config }: { config: RuntimeConfig }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const api = useContentApi(config);
  const [search, setSearch] = useSearchParams();
  const page = pageOf(search.get('page'));
  const loaded = useLoaded(() => api.listSkills(page), String(page));
  const data = loaded.result?.kind === 'ok' ? loaded.result.data : null;
  const failed = loaded.result !== null && loaded.result.kind !== 'ok';
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const pick = (text: { vi: string | null; en: string | null }) =>
    (lang === 'vi' ? (text.vi ?? text.en) : (text.en ?? text.vi)) ?? '';

  function open(next: Dialog, button: HTMLElement | null) {
    opener.current = button;
    setDialog(next);
  }

  function close() {
    setDialog(null);
    setDeleteError(null);
    window.setTimeout(() => {
      if (opener.current?.isConnected) opener.current.focus();
      else heading.current?.focus();
    }, 0);
  }

  async function remove(item: SkillDto) {
    setDeleting(true);
    setDeleteError(null);
    const result = await api.deleteSkill(item.id, Number(item.version));
    setDeleting(false);
    if (result.kind === 'ok') {
      clearDraft(draftKeyOf('skill', item.id));
      setDialog(null);
      toast.show(t('content.toast.deleted', { title: pick(item.name) }));
      // The page may be empty now: go back one page.
      if (data && data.items.length === 1 && page > 1) {
        setSearch(page - 1 <= 1 ? {} : { page: String(page - 1) });
      } else {
        loaded.reload();
      }
      heading.current?.focus();
    } else if (result.kind === 'conflict' || result.kind === 'not-found') {
      setDialog(null);
      toast.show(failureText(t, result), { persistent: true });
      loaded.reload();
    } else if (result.kind !== 'unauthenticated') {
      setDeleteError(failureText(t, result));
    }
  }

  function saved(created: boolean) {
    toast.show(t('content.toast.saved'));
    close();
    // A new skill goes to the end of the list: show the page it is on.
    const last =
      created && data ? Math.ceil((Number(data.total) + 1) / Number(data.pageSize)) : page;
    if (last !== page) {
      setSearch(last <= 1 ? {} : { page: String(last) });
    } else {
      loaded.reload();
    }
  }

  return (
    <section
      aria-labelledby="skills-heading"
      className="flex flex-col gap-4"
      data-testid="skills-page"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1
          id="skills-heading"
          ref={heading}
          tabIndex={-1}
          className="text-xl font-semibold focus:outline-none"
        >
          {t('content.skills.title')}
        </h1>
        <Button
          className="min-h-11"
          data-testid="skill-new"
          onClick={(event) => open({ kind: 'edit', item: null }, event.currentTarget)}
        >
          {t('content.skills.new')}
        </Button>
      </div>
      {loaded.result === null && (
        <p role="status" data-testid="skills-loading">
          {t('common.loading')}
        </p>
      )}
      {failed && (
        <div role="alert" data-testid="skills-failed">
          <p className="text-danger">{t('content.list.loadFailed')}</p>
          <Button
            variant="ghost"
            className="mt-2 min-h-11"
            data-testid="skills-retry"
            onClick={loaded.reload}
          >
            {t('common.retry')}
          </Button>
        </div>
      )}
      {data && data.items.length === 0 && (
        <p className="text-sm text-muted-foreground" data-testid="skills-empty">
          {t('content.skills.empty')}
        </p>
      )}
      {data && data.items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" data-testid="skills-table">
            <caption className="sr-only">{t('content.skills.caption')}</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="p-2">
                  {t('content.field.name')}
                </th>
                <th scope="col" className="p-2">
                  {t('content.field.group')}
                </th>
                <th scope="col" className="p-2">
                  <span className="sr-only">{t('content.row.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.id} className="border-b border-border" data-testid="skill-row">
                  <td className="break-words p-2" data-testid="skill-name">
                    {pick(item.name)}
                  </td>
                  <td className="break-words p-2 text-muted-foreground" data-testid="skill-group">
                    {pick(item.group)}
                  </td>
                  <td className="p-2">
                    <div className="flex flex-wrap justify-end gap-1">
                      <Button
                        variant="ghost"
                        className="min-h-11"
                        aria-label={t('content.skills.editFor', { title: pick(item.name) })}
                        data-testid="skill-edit"
                        onClick={(event) => open({ kind: 'edit', item }, event.currentTarget)}
                      >
                        {t('content.row.edit')}
                      </Button>
                      <Button
                        variant="ghost"
                        className="min-h-11 text-danger"
                        aria-label={t('content.skills.deleteFor', { title: pick(item.name) })}
                        data-testid="skill-delete"
                        onClick={(event) => open({ kind: 'delete', item }, event.currentTarget)}
                      >
                        {t('content.experience.delete')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.total > 0 && (
        <Pagination
          testId="skills-pager"
          page={Number(data.page)}
          pageSize={Number(data.pageSize)}
          total={Number(data.total)}
          onPage={(next) => setSearch(next <= 1 ? {} : { page: String(next) })}
        />
      )}

      {dialog?.kind === 'edit' && (
        <SkillEditorDialog
          api={api}
          item={dialog.item}
          onSaved={() => saved(dialog.item === null)}
          onGone={() => {
            toast.show(t('content.failure.gone'), { persistent: true });
            close();
            loaded.reload();
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          testId="skill-delete-dialog"
          title={t('content.erase.title')}
          body={t('content.erase.skillBody', { title: pick(dialog.item.name) })}
          warning={t('content.erase.warning')}
          confirmLabel={t('content.experience.delete')}
          busy={deleting}
          failed={deleteError}
          onConfirm={() => void remove(dialog.item)}
          onClose={close}
        />
      )}
    </section>
  );
}
