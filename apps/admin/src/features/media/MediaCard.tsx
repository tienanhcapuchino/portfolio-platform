import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';
import type { MediaItem, MediaUsage } from './mediaApi';

/** The places named on a card before the rest is folded behind a button; the full list is always one click away. */
export const VISIBLE_PLACES = 5;

/** About the height of the open menu (five rows of 44px and its padding): below this much room it opens upwards. */
const MENU_HEIGHT = 240;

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

/** Where the admin edits a place that uses an image: a project and a policy page have an editor of their own; the profile is one page. */
function placeLink(usage: MediaUsage): string {
  if (usage.kind === 'project') return `/projects/${usage.id}`;
  if (usage.kind === 'sitepage') return `/pages/${usage.id}`;
  return '/profile';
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
  const [allPlaces, setAllPlaces] = useState(false);
  const [up, setUp] = useState(false);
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
  // An older API answers without the places: the card then shows the count only, never a broken page.
  const places = item.usages ?? [];
  // The places are each named once, so the label counts them; the count of usage rows is the fallback (BR10).
  const placeCount = places.length > 0 ? places.length : item.usageCount;
  const shown = allPlaces ? places : places.slice(0, VISIBLE_PLACES);
  const hidden = places.length - shown.length;
  const menuId = `media-menu-${item.id}`;
  // "Remove from project cover" is offered only for an image a project uses (an older API without the places: when it is used at all).
  const usedByProject =
    places.length === 0 ? item.usageCount > 0 : places.some((usage) => usage.kind === 'project');
  const actions = ACTIONS.filter(({ action }) => action !== 'remove-cover' || usedByProject);

  function toggleMenu() {
    if (!open && button.current) {
      const rect = button.current.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom;
      setUp(below < MENU_HEIGHT && rect.top > below);
    }
    setOpen((value) => !value);
  }

  return (
    <li
      ref={root}
      className="relative flex flex-col rounded-lg border border-border bg-card"
      data-testid="media-card"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <div className="aspect-video overflow-hidden rounded-t-lg bg-muted">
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
            {placeCount > 0
              ? t('media.card.usage', { count: String(placeCount) })
              : t('media.card.unused')}
          </p>
          {places.length > 0 && (
            <ul
              className="m-0 mt-1 flex list-none flex-col gap-0.5 p-0"
              data-testid="media-card-places"
            >
              {shown.map((usage) => (
                <li
                  key={`${usage.kind}-${usage.id}`}
                  className="break-words text-xs"
                  data-testid="media-card-place"
                >
                  {/* A project in the trash has no editor to go to: it is named, and marked as in the trash. */}
                  {usage.deleted ? (
                    <span>{usage.title}</span>
                  ) : (
                    <Link
                      to={placeLink(usage)}
                      className="font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      data-testid="media-card-place-link"
                    >
                      {usage.title}
                    </Link>
                  )}
                  {usage.kind === 'sitepage' && (
                    <span className="text-muted-foreground"> {t('media.inUse.kindPage')}</span>
                  )}
                  {usage.kind === 'profile' && (
                    <span className="text-muted-foreground"> {t('media.inUse.kindProfile')}</span>
                  )}
                  {usage.deleted && (
                    <span className="text-muted-foreground">
                      {' '}
                      {t('media.inUse.deletedProject')}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="mt-1 min-h-11 rounded-md px-2 text-sm text-danger underline underline-offset-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            aria-label={t('media.card.delete', { name: item.fileName })}
            data-testid="media-card-delete"
            onClick={(event) => onAction('delete', item, event.currentTarget)}
          >
            {t('media.action.delete')}
          </button>
          {places.length > VISIBLE_PLACES && (
            <button
              type="button"
              className="mt-1 min-h-11 text-xs underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              aria-expanded={allPlaces}
              data-testid="media-card-places-toggle"
              onClick={() => setAllPlaces((value) => !value)}
            >
              {allPlaces
                ? t('media.card.fewerPlaces')
                : t('media.card.morePlaces', { count: String(hidden) })}
            </button>
          )}
        </div>
        {/* The menu hangs from its button and is not clipped by the card: it opens upwards near the bottom of the screen. */}
        <div className="relative shrink-0">
          <button
            ref={button}
            type="button"
            className="min-h-11 min-w-11 rounded-md hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            aria-haspopup="true"
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            aria-label={t('media.card.menu', { name: item.fileName })}
            data-testid="media-card-menu"
            onClick={toggleMenu}
          >
            <span aria-hidden="true">⋮</span>
          </button>
          {open && (
            <ul
              id={menuId}
              className={`absolute right-0 z-20 m-0 flex w-max max-w-[16rem] list-none flex-col rounded-md border border-border bg-card p-1 shadow-md ${up ? 'bottom-full mb-1' : 'top-full mt-1'}`}
              data-testid="media-card-actions"
            >
              {actions.map(({ action, label }) => (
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
        </div>
      </div>
    </li>
  );
}
