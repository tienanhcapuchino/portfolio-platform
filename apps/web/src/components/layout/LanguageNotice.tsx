import { SiteLink } from '@/components/ui/SiteLink';
import type { Locale } from '@/lib/config';
import { languageName, translator } from '@/lib/i18n';
import { localizedPath, otherLocale } from '@/lib/locale-path';

export interface LanguageNoticeProps {
  readonly locale: Locale;
  /** Language independent path of the item (`/projects/x`) and of the list to go back to. */
  readonly path: string;
  readonly listPath: string;
  /** True when the item exists in the other language, so a link to it makes sense (P9). */
  readonly existsInOther: boolean;
}

/**
 * The page of an item that has no text in the language of the address (P9, PS3): it says so, links
 * to the other language when the item has it and always to the list. It is answered as a page, not
 * as an error, and is not indexed.
 */
export function LanguageNotice({ locale, path, listPath, existsInOther }: LanguageNoticeProps) {
  const t = translator(locale);
  const other = otherLocale(locale);
  return (
    <section className="notice" aria-labelledby="notice-title" data-testid="language-notice">
      <h1 id="notice-title">{t('notice.missing', { language: languageName(locale, locale) })}</h1>
      <ul>
        {existsInOther ? (
          <li>
            <SiteLink
              href={localizedPath(other, path)}
              hrefLang={other}
              data-testid="notice-other-language"
            >
              {t('notice.backTo', { language: languageName(other, locale) })}
            </SiteLink>
          </li>
        ) : null}
        <li>
          <SiteLink href={localizedPath(locale, listPath)} data-testid="notice-list">
            {t('notice.toList')}
          </SiteLink>
        </li>
      </ul>
    </section>
  );
}
