import { useEffect, useRef, useState } from 'react';
import type { MediaRef } from '@portfolio/api-client';
import { Button } from '@/components/ui/button';
import { MediaPickerDialog } from '@/features/content/MediaPickerDialog';
import type { MediaItem } from '@/features/media/mediaApi';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { FAVICON_MIN_EDGE, faviconIssueOf, fieldElementId } from './brandingModel';

/**
 * One image of the settings: a thumbnail, Choose and Remove. The image is chosen from the library only (BR22.6: nothing
 * is typed, no address from outside); for a favicon the picker refuses an image that is not square or too small and stays
 * open, saying why (S2, BR23.1). A thumbnail that does not load says so and offers Choose again (R-07).
 */
export function ImagePicker({
  config,
  imageBase,
  field,
  slotLabel,
  value,
  purpose,
  errors,
  hint,
  onChange,
}: {
  config: RuntimeConfig;
  imageBase: string;
  /** The field of the API this image is, for example `sharedLogo.light` or `favicon`. */
  field: string;
  slotLabel: string;
  value: MediaRef | null;
  purpose: 'logo' | 'favicon';
  errors: readonly string[];
  hint?: string;
  onChange: (value: MediaRef | null) => void;
}) {
  const { t } = useI18n();
  const [picking, setPicking] = useState(false);
  const [brokenPath, setBrokenPath] = useState<string | null>(null);
  const id = fieldElementId(field);
  const wasPicking = useRef(false);

  // The dialog is removed when it closes, so the button that opened it takes the focus back (NFR24).
  useEffect(() => {
    if (wasPicking.current && !picking) {
      document.getElementById(id)?.focus();
    }
    wasPicking.current = picking;
  }, [picking, id]);

  const broken = value !== null && (!value.path || brokenPath === value.path);
  const describedBy = [hint ? `${id}-hint` : '', errors.length > 0 ? `${id}-errors` : '']
    .filter(Boolean)
    .join(' ');

  /** A favicon must be square and at least 256 px: the picker stays open and says why (S2). */
  function refuseFavicon(item: MediaItem): string | null {
    const width = Number(item.width);
    const height = Number(item.height);
    if (faviconIssueOf(width, height) === null) {
      return null;
    }
    return t('branding.favicon.refused', {
      min: String(FAVICON_MIN_EDGE),
      width: String(width),
      height: String(height),
    });
  }

  return (
    <div className="flex flex-col gap-1" data-testid={`${id}-slot`}>
      <p className="text-sm font-medium">{slotLabel}</p>
      <div className="flex flex-wrap items-center gap-2">
        {value === null && (
          <span className="text-sm text-muted-foreground" data-testid={`${id}-none`}>
            {t('branding.image.none')}
          </span>
        )}
        {value !== null && !broken && (
          <img
            src={`${imageBase}${value.path ?? ''}`}
            alt={slotLabel}
            width={value.width ?? undefined}
            height={value.height ?? undefined}
            className="h-12 w-auto max-w-40 rounded border border-border bg-muted object-contain"
            data-testid={`${id}-thumb`}
            onError={() => setBrokenPath(value.path ?? '')}
          />
        )}
        {broken && (
          <span className="text-sm text-danger" data-testid={`${id}-broken`}>
            {t('branding.image.broken')}
          </span>
        )}
        <Button
          variant="ghost"
          id={id}
          className="min-h-11 border border-border"
          aria-label={t('branding.image.chooseFor', { slot: slotLabel })}
          aria-describedby={describedBy || undefined}
          aria-invalid={errors.length > 0}
          data-testid={id}
          onClick={() => setPicking(true)}
        >
          {t('branding.image.choose')}
        </Button>
        {value !== null && (
          <Button
            variant="ghost"
            className="min-h-11"
            aria-label={t('branding.image.removeFor', { slot: slotLabel })}
            data-testid={`${id}-remove`}
            onClick={() => onChange(null)}
          >
            {t('branding.image.remove')}
          </Button>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      <div id={`${id}-errors`} role="status" aria-live="polite">
        {errors.map((text) => (
          <p key={text} className="text-sm text-danger" data-testid={`${id}-error`}>
            {text}
          </p>
        ))}
      </div>
      {picking && (
        <MediaPickerDialog
          config={config}
          title={t('branding.image.pickTitle', { slot: slotLabel })}
          validate={purpose === 'favicon' ? refuseFavicon : undefined}
          onPick={(item) => {
            setBrokenPath(null);
            onChange({
              mediaId: item.id,
              path: item.publicPath,
              width: Number(item.width),
              height: Number(item.height),
            });
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  );
}
