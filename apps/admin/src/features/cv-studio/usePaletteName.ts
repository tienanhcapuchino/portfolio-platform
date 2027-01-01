import { useI18n } from '@/i18n/I18nProvider';
import type { CvPalette } from './cvApi';

/** The sets of the two templates are named in the language of the admin; the others keep the name the owner gave. */
export function usePaletteName(): (palette: CvPalette) => string {
  const { t } = useI18n();
  return (palette) =>
    palette.builtin && palette.template ? t(`cv.palette.${palette.template}`) : palette.name;
}
