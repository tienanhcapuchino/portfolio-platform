import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';
import type { MediaItem } from './mediaApi';

export type CardAction = 'copy' | 'set-cover' | 'remove-cover' | 'alt' | 'delete';

const ACTIONS: readonly { action: CardAction; label: MessageKey }[] = [
  { action: 'copy', label: 'media.action.copy' },
  { action: 'set-cover', label: 'media.action.setCover' },
  { action: 'remove-cover', label: 'media.action.removeCover' },
  { action: 'alt', label: 'media.action.alt' },
  { action: 'delete', label: 'media.action.delete' },
];

/** `1.5 MB`, `320 KB`: the size of the stored WebP file. */
export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * One image of the grid: the picture, the file name, the size and where it is used, and a menu button with the
 * actions (BR3). The menu is a list of buttons under the button; Escape closes it and the focus returns to the
 * button. The button is what the page returns the focus to after a dialog.
 */
export function MediaCard({
  item,
  imageUrl,
  onAction,
}: {
  item: MediaItem;
  imageUrl: string;
  onAction: (action: CardAction, item: MediaItem, button: HTMLButtonElement) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    function away(event: PointerEvent) {
      if (root.current && !root.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const alt = item.altVi || item.altEn || item.fileName;
  const menuId = `media-menu-${item.id}`;

  return (
    <li
      ref={root}
      className="relative flex flex-col overflow-hidden rounded-lg border border-border bg-card"
      data-testid="media-card"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <div className="aspect-video bg-muted">
        <img
          src={imageUrl}
          alt={alt}
          width={item.width}
          height={item.height}
          loading="lazy"
          className="h-full w-full object-cover"
          data-testid="media-card-image"
        />
      </div>
      <div className="flex items-start justify-between gap-2 p-2">
        <div className="min-w-0 text-sm">
          <p className="break-words font-medium" data-testid="media-card-name">
            {item.fileName}
          </p>
          <p className="text-xs text-muted-foreground" data-testid="media-card-size">
            {t('media.card.size', {
              width: String(item.width),
              height: String(item.height),
              size: formatBytes(Number(item.sizeBytes)),
            })}
          </p>
          <p className="text-xs text-muted-foreground" data-testid="media-card-usage">
            {item.usageCount > 0
              ? t('media.card.usage', { count: String(item.usageCount) })
              : t('media.card.unused')}
          </p>
        </div>
        <button
          ref={button}
          type="button"
          className="min-h-11 min-w-11 rounded-md hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          aria-haspopup="true"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-label={t('media.card.menu', { name: item.fileName })}
          data-testid="media-card-menu"
          onClick={() => setOpen((value) => !value)}
        >
          <span aria-hidden="true">⋮</span>
        </button>
      </div>
      {open && (
        <ul
          id={menuId}
          className="absolute right-2 top-1/2 z-10 m-0 flex list-none flex-col rounded-md border border-border bg-card p-1 shadow-md"
          data-testid="media-card-actions"
        >
          {ACTIONS.map(({ action, label }) => (
            <li key={action}>
              <button
                type="button"
                className="min-h-11 w-full rounded px-3 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                data-testid={`media-action-${action}`}
                onClick={() => {
                  setOpen(false);
                  if (button.current) {
                    onAction(action, item, button.current);
                  }
                }}
              >
                {t(label)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
