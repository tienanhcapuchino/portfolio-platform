import { useRef } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { isPublishedState } from './limits';
import { useContentApi } from './useContentApi';
import { useLoaded } from './useLoaded';

/** The policy pages (BR8.1): a fixed set, so the list has no Create and no Delete, only a link to edit each. */
export function SitePageListPage({ config }: { config: RuntimeConfig }) {
  const { t } = useI18n();
  const api = useContentApi(config);
  const heading = useRef<HTMLHeadingElement>(null);
  const loaded = useLoaded(() => api.listPages(), 'pages');
  const items = loaded.result?.kind === 'ok' ? loaded.result.data : null;
  const failed = loaded.result !== null && loaded.result.kind !== 'ok';

  return (
    <section
      aria-labelledby="pages-heading"
      className="flex flex-col gap-4"
      data-testid="pages-page"
    >
      <h1
        id="pages-heading"
        ref={heading}
        tabIndex={-1}
        className="text-xl font-semibold focus:outline-none"
      >
        {t('content.pages.title')}
      </h1>
      <p className="text-sm text-muted-foreground">{t('content.pages.hint')}</p>
      {loaded.result === null && (
        <p role="status" data-testid="pages-loading">
          {t('common.loading')}
        </p>
      )}
      {failed && (
        <div role="alert" data-testid="pages-failed">
          <p className="text-danger">{t('content.list.loadFailed')}</p>
          <Button
            variant="ghost"
            className="mt-2 min-h-11"
            data-testid="pages-retry"
            onClick={loaded.reload}
          >
            {t('common.retry')}
          </Button>
        </div>
      )}
      {items && items.length === 0 && (
        <p className="text-sm text-muted-foreground" data-testid="pages-empty">
          {t('content.pages.empty')}
        </p>
      )}
      {items && items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" data-testid="pages-table">
            <caption className="sr-only">{t('content.pages.caption')}</caption>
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
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-border" data-testid="page-row">
                  <td className="break-words p-2">
                    <Link
                      to={`/pages/${item.id}`}
                      className="font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                      data-testid="page-title"
                    >
                      {item.title}
                    </Link>
                  </td>
                  <td className="break-all p-2 text-muted-foreground" data-testid="page-slug">
                    {item.slug}
                  </td>
                  <td className="p-2" data-testid="page-en">
                    {t(
                      isPublishedState(item.publication.en)
                        ? 'content.state.published'
                        : 'content.state.draft',
                    )}
                  </td>
                  <td className="p-2" data-testid="page-vi">
                    {t(
                      isPublishedState(item.publication.vi)
                        ? 'content.state.published'
                        : 'content.state.draft',
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
