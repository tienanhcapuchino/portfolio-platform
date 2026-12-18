import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';
import { ModalDialog } from './ModalDialog';
import type { MediaItem, MediaUsage } from './mediaApi';

/** The name of a role of the settings of the look ("logo" or "favicon") in the language of the admin. */
const roleKey = (role: string): MessageKey =>
  role === 'favicon' ? 'branding.role.favicon' : 'branding.role.logo';

/** Why an image cannot be deleted: the projects whose cover it is, a project in the trash named as such (BR4.2). */
export function InUseDialog({
  item,
  usages,
  onClose,
}: {
  item: MediaItem;
  usages: readonly MediaUsage[];
  onClose: () => void;
}) {
  const { t } = useI18n();
  const settingsText = (roles: string): string => {
    const names = roles.split(', ').map((role) => t(roleKey(role)));
    return t('media.inUse.settings', { roles: names.join(', ') });
  };
  return (
    <ModalDialog
      titleId="media-inuse-title"
      title={t('media.inUse.title')}
      testId="media-inuse-dialog"
      role="alertdialog"
      onClose={onClose}
    >
      <p className="mt-2 break-words text-sm">{t('media.inUse.body', { name: item.fileName })}</p>
      <ul className="mt-2 list-disc pl-5 text-sm" data-testid="media-inuse-list">
        {usages.map((usage) => (
          <li
            key={`${usage.kind}-${usage.id}`}
            data-testid="media-inuse-item"
            className="break-words"
          >
            {/* The settings of the look of the site (U11): the title of the usage is the roles, "favicon, logo". */}
            {usage.kind === 'sitesettings' ? settingsText(usage.title) : usage.title}
            {/* A policy page or the profile is named as such; a project, the common case, is not (BR10.4). */}
            {usage.kind === 'sitepage' && (
              <span className="text-muted-foreground"> {t('media.inUse.kindPage')}</span>
            )}
            {usage.kind === 'profile' && (
              <span className="text-muted-foreground"> {t('media.inUse.kindProfile')}</span>
            )}
            {usage.deleted && (
              <span className="text-muted-foreground"> {t('media.inUse.deletedProject')}</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted-foreground">{t('media.inUse.hint')}</p>
      {usages.some((usage) => usage.kind === 'sitesettings') && (
        <p className="mt-1 text-sm text-muted-foreground" data-testid="media-inuse-settings-hint">
          {t('media.inUse.settingsHint')}
        </p>
      )}
      <div className="mt-4 flex justify-end">
        <Button
          className="min-h-11"
          data-autofocus
          data-testid="media-inuse-close"
          onClick={onClose}
        >
          {t('media.inUse.close')}
        </Button>
      </div>
    </ModalDialog>
  );
}
