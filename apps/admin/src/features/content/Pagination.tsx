import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';

/** The pages of a list of `pageSize` rows with the total (BR13.1); both buttons work with the keyboard. */
export function Pagination({
  testId,
  page,
  pageSize,
  total,
  onPage,
}: {
  testId: string;
  page: number;
  pageSize: number;
  total: number;
  onPage: (next: number) => void;
}) {
  const { t } = useI18n();
  const pages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  return (
    <nav
      aria-label={t('content.pager.label')}
      className="flex flex-wrap items-center justify-between gap-2"
      data-testid={testId}
    >
      <Button
        variant="ghost"
        className="min-h-11"
        disabled={page <= 1}
        data-testid={`${testId}-prev`}
        onClick={() => onPage(page - 1)}
      >
        {t('content.pager.prev')}
      </Button>
      <span className="text-sm" data-testid={`${testId}-status`}>
        {t('content.pager.status', {
          page: String(page),
          pages: String(pages),
          total: String(total),
        })}
      </span>
      <Button
        variant="ghost"
        className="min-h-11"
        disabled={page >= pages}
        data-testid={`${testId}-next`}
        onClick={() => onPage(page + 1)}
      >
        {t('content.pager.next')}
      </Button>
    </nav>
  );
}
