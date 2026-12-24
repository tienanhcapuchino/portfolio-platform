import type { CvAvailability } from '@portfolio/api-client';
import { CvDownloadButton } from '@/components/pages/CvDownloadButton';
import type { Locale } from '@/lib/config';
import { languageName, translator } from '@/lib/i18n';
import { otherLocale } from '@/lib/locale-path';

export interface CvActionProps {
  readonly locale: Locale;
  /** Null when the API did not say: the button is shown and the download answers for itself. */
  readonly availability: CvAvailability | null;
  readonly variant?: 'primary' | 'secondary' | 'link';
  readonly testId?: string;
}

/** The language of the PDF to offer: the one of the page, else the other one, else none (PS14). */
export function cvLanguage(locale: Locale, availability: CvAvailability | null): Locale | null {
  const other = otherLocale(locale);
  const has = (language: Locale) => availability === null || availability[language];
  return has(locale) ? locale : has(other) ? other : null;
}

/**
 * The CV button of a page (PS14): the PDF in the language of the page; when only the other
 * language can be built, that one, said openly; when none can, a message and no button.
 */
export function CvAction({ locale, availability, variant, testId }: CvActionProps) {
  const t = translator(locale);
  const other = otherLocale(locale);
  const offered = cvLanguage(locale, availability);
  const shared = {
    loadingLabel: t('cv.loading'),
    rateLimitedText: t('cv.rateLimited'),
    errorText: t('cv.error'),
    retryLabel: t('cv.retry'),
    variant,
    testId,
  };

  if (offered === locale) {
    return (
      <CvDownloadButton
        {...shared}
        lang={locale}
        label={t('cv.download', { language: languageName(locale, locale) })}
        unavailableText={t('cv.unavailable', { language: languageName(locale, locale) })}
      />
    );
  }
  if (offered === other) {
    return (
      <CvDownloadButton
        {...shared}
        lang={other}
        label={t('cv.downloadOther', { language: languageName(other, locale) })}
        unavailableText={t('cv.unavailable', { language: languageName(other, locale) })}
      />
    );
  }
  return (
    <p className="cv-message" data-testid={`${testId ?? 'cv-download'}-none`}>
      {t('cv.noneAvailable')}
    </p>
  );
}
