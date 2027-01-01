import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import type { MediaRef } from '@portfolio/api-client';
import { themePalettes } from '@portfolio/design-tokens';
import type { ThemeId } from '@portfolio/design-tokens';
import { useI18n } from '@/i18n/I18nProvider';
import { ownerYear } from '@/lib/owner-year';
import { chooseLogo, clean, renderCopyright } from './brandingModel';
import type { BrandingForm } from './brandingModel';

type Mode = 'light' | 'dark';

/** The colours of a theme in one mode as custom properties; the utilities of the page read them (BR26.3). */
function varsOf(theme: ThemeId, mode: Mode): CSSProperties {
  const palette = themePalettes[theme];
  return {
    '--pf-background': palette.background[mode],
    '--pf-foreground': palette.foreground[mode],
    '--pf-card': palette.card[mode],
    '--pf-muted': palette.muted[mode],
    '--pf-muted-foreground': palette.mutedForeground[mode],
    '--pf-primary': palette.primary[mode],
    '--pf-primary-foreground': palette.primaryForeground[mode],
    '--pf-border': palette.border[mode],
    colorScheme: mode,
  } as CSSProperties;
}

function Logo({
  image,
  base,
  className,
}: {
  image: MediaRef | null;
  base: string;
  className: string;
}) {
  if (!image?.path) {
    return null;
  }
  return <img src={`${base}${image.path}`} alt="" aria-hidden="true" className={className} />;
}

/**
 * Two small drawings of the public site and the admin built in the page from the values being chosen, saved or not,
 * with the colours of the chosen themes (BR26.3). The light/dark switch changes only the drawings, never the mode of
 * the person using the admin. The drawings are `aria-hidden` and a line of text above them says what they are, so a
 * screen reader does not read pretend content (NFR24).
 */
export function PreviewPane({
  form,
  fallbackName,
  imageBase,
}: {
  form: BrandingForm;
  /** The name shown while the Site name field is empty: the name the public look already has. */
  fallbackName: string | null;
  imageBase: string;
}) {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>('light');
  const describeId = useId();
  const name = clean(form.siteName) ?? fallbackName ?? t('branding.preview.siteFallback');
  const copyright = renderCopyright(form.copyrightText, ownerYear(), name);

  const pick = (site: 'public' | 'admin'): MediaRef | null => {
    const logo = chooseLogo(form, site);
    return logo ? (mode === 'dark' && logo.dark ? logo.dark : logo.light) : null;
  };
  const publicLogo = pick('public');
  const adminLogo = pick('admin');

  return (
    <section aria-labelledby={`${describeId}-title`} data-testid="branding-preview">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${describeId}-title`} className="text-lg font-semibold">
          {t('branding.preview.title')}
        </h2>
        <fieldset className="m-0 flex items-center gap-3 border-0 p-0">
          <legend className="sr-only">{t('branding.preview.mode')}</legend>
          {(['light', 'dark'] as const).map((value) => (
            <label key={value} className="flex min-h-11 items-center gap-1 text-sm">
              <input
                type="radio"
                name="branding-preview-mode"
                value={value}
                checked={mode === value}
                data-testid={`branding-preview-${value}`}
                onChange={() => setMode(value)}
              />
              {t(value === 'light' ? 'branding.preview.light' : 'branding.preview.dark')}
            </label>
          ))}
        </fieldset>
      </div>
      <p id={describeId} className="mt-1 text-sm text-muted-foreground">
        {t('branding.preview.describe')}
      </p>
      <div className="mt-2 grid gap-3 lg:grid-cols-2">
        <div
          aria-hidden="true"
          className="flex flex-col gap-3 rounded-md border border-border bg-background p-3 text-foreground"
          style={varsOf(form.publicTheme, mode)}
          data-testid="branding-preview-public"
        >
          <p className="text-xs text-muted-foreground">{t('branding.preview.public')}</p>
          <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-card p-2">
            <span className="flex min-w-0 items-center gap-2">
              <Logo image={publicLogo} base={imageBase} className="h-6 w-auto max-w-24" />
              {(publicLogo === null || form.logoDisplayMode === 'besideName') && (
                <span className="truncate text-sm font-semibold" data-testid="preview-public-name">
                  {name}
                </span>
              )}
            </span>
            <span className="flex gap-2 text-xs text-muted-foreground">
              <span>{t('branding.preview.navProjects')}</span>
              <span>{t('branding.preview.navCv')}</span>
            </span>
          </div>
          <div className="h-8 rounded-md bg-muted" />
          <p
            className="break-words text-xs text-muted-foreground"
            data-testid="preview-public-copyright"
          >
            {copyright}
          </p>
        </div>
        <div
          aria-hidden="true"
          className="flex flex-col gap-3 rounded-md border border-border bg-background p-3 text-foreground"
          style={varsOf(form.adminTheme, mode)}
          data-testid="branding-preview-admin"
        >
          <p className="text-xs text-muted-foreground">{t('branding.preview.admin')}</p>
          <div className="flex gap-2">
            <div className="flex w-1/2 min-w-0 flex-col gap-2 rounded-md border border-border bg-card p-2">
              <Logo image={adminLogo} base={imageBase} className="h-6 w-auto max-w-24" />
              {adminLogo === null && (
                <span className="truncate text-sm font-semibold" data-testid="preview-admin-name">
                  {name}
                </span>
              )}
              <span className="h-2 rounded bg-muted" />
              <span className="h-2 rounded bg-muted" />
              <p className="break-words text-xs text-muted-foreground">{copyright}</p>
            </div>
            <div className="flex w-1/2 flex-col items-center justify-center gap-2 rounded-md border border-border bg-card p-2">
              <Logo image={adminLogo} base={imageBase} className="h-6 w-auto max-w-24" />
              <span className="rounded-md bg-primary px-3 py-1 text-xs text-primary-foreground">
                {t('branding.preview.login')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
