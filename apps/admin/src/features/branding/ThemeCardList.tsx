import { themeIds, themePalettes } from '@portfolio/design-tokens';
import type { ThemeId } from '@portfolio/design-tokens';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n/messages';
import { cn } from '@/lib/cn';
import { fieldElementId } from './brandingModel';

export type SiteKind = 'public' | 'admin';

const themeName = (id: ThemeId): MessageKey => `branding.theme.name.${id}`;

/**
 * The five themes of one site as a group of radio buttons, one card each (NFR24): a swatch of the palette, the name and,
 * for the chosen one, the word "Selected" (the choice is never only a colour or a border). The two sites choose
 * independently (BR24.2). The swatch is the light palette of the theme, drawn from the constants of the token package.
 */
export function ThemeCardList({
  site,
  value,
  errors,
  onChange,
}: {
  site: SiteKind;
  value: ThemeId;
  errors: readonly string[];
  onChange: (value: ThemeId) => void;
}) {
  const { t } = useI18n();
  const siteName = t(site === 'public' ? 'branding.theme.public' : 'branding.theme.admin');
  const field = site === 'public' ? 'publicTheme' : 'adminTheme';
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0" data-testid={`branding-theme-${site}`}>
      <legend className="mb-1 text-sm font-medium">
        {t('branding.theme.groupLabel', { site: siteName })}
      </legend>
      <div className="flex flex-wrap gap-2">
        {themeIds.map((id) => {
          const checked = id === value;
          const palette = themePalettes[id];
          const swatches = [
            palette.background.light,
            palette.foreground.light,
            palette.primary.light,
          ];
          return (
            <label
              key={id}
              className={cn(
                'flex min-h-11 min-w-28 cursor-pointer flex-col gap-1 rounded-md border bg-background p-2 text-sm',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
                checked ? 'border-primary ring-2 ring-primary' : 'border-border',
              )}
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`branding-theme-${site}`}
                  value={id}
                  checked={checked}
                  id={checked ? fieldElementId(field) : undefined}
                  aria-label={t('branding.theme.option', {
                    site: siteName,
                    theme: t(themeName(id)),
                  })}
                  aria-invalid={errors.length > 0}
                  data-testid={`branding-theme-${site}-${id}`}
                  onChange={() => onChange(id)}
                />
                <span className="font-medium">{t(themeName(id))}</span>
              </span>
              <span className="flex gap-1" aria-hidden="true">
                {swatches.map((color) => (
                  <span
                    key={color}
                    className="size-4 rounded-full border border-border"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
              <span
                className="text-xs text-muted-foreground"
                data-testid={`branding-theme-${site}-${id}-state`}
              >
                {checked ? t('branding.theme.selected') : ''}
              </span>
            </label>
          );
        })}
      </div>
      {errors.map((text) => (
        <p
          key={text}
          className="mt-1 text-sm text-danger"
          data-testid={`branding-theme-${site}-error`}
        >
          {text}
        </p>
      ))}
    </fieldset>
  );
}
