import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { ProjectListItem } from './contentApi';
import { formatDate } from './format';

/** The Trash tab (BR3.3): each deleted project with the day it was deleted, Restore and Delete permanently. */
export function TrashView({
  items,
  busyId,
  onRestore,
  onErase,
}: {
  items: readonly ProjectListItem[];
  busyId: string | null;
  onRestore: (item: ProjectListItem) => void;
  onErase: (item: ProjectListItem) => void;
}) {
  const { t, lang } = useI18n();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm" data-testid="trash-table">
        <caption className="sr-only">{t('content.trash.caption')}</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="p-2">
              {t('content.col.title')}
            </th>
            <th scope="col" className="p-2">
              {t('content.col.deleted')}
            </th>
            <th scope="col" className="p-2">
              <span className="sr-only">{t('content.row.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-border" data-testid="trash-row">
              <td className="break-words p-2" data-testid="trash-title">
                {item.title}
              </td>
              <td className="p-2" data-testid="trash-deleted">
                {formatDate(item.deletedAt, lang)}
              </td>
              <td className="p-2">
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="ghost"
                    className="min-h-11"
                    disabled={busyId === item.id}
                    aria-label={t('content.trash.restoreFor', { title: item.title })}
                    data-testid="trash-restore"
                    onClick={() => onRestore(item)}
                  >
                    {t('content.trash.restore')}
                  </Button>
                  <Button
                    variant="ghost"
                    className="min-h-11 text-danger"
                    disabled={busyId === item.id}
                    aria-label={t('content.trash.eraseFor', { title: item.title })}
                    data-testid="trash-erase"
                    onClick={() => onErase(item)}
                  >
                    {t('content.trash.erase')}
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
