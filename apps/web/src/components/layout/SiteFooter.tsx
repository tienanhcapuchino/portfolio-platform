import type { LinkResponse } from '@portfolio/api-client';
import { SiteLink } from '@/components/ui/SiteLink';
import { renderCopyright } from '@/lib/branding/copyright';
import { features, type Locale } from '@/lib/config';
import { currentMonth } from '@/lib/current-month';
import { linkOfKind } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

export interface SiteFooterProps {
  readonly locale: Locale;
  readonly siteName: string;
  /** The copyright text the owner saved, with `{year}` and `{name}`; empty or missing is the default (BR21.5). */
  readonly copyrightText?: string | null;
  /** The links of the profile; the footer shows GitHub and LinkedIn when the owner has them. */
  readonly links?: readonly LinkResponse[];
}

/**
 * The copyright line is plain text: React escapes it, so markup the owner typed shows as written
 * and never runs (BR25.4). The privacy policy is always linked (PS27); the RSS feed only when it is on (PS16); GitHub and
 * LinkedIn come from the profile and are left out when there is no link. There is no colour picker on the public site: the
 * theme is chosen in the admin.
 */
export function SiteFooter({
  locale,
  siteName,
  copyrightText = null,
  links = [],
}: SiteFooterProps) {
  const t = translator(locale);
  const { year } = currentMonth();
  const github = linkOfKind(links, 'github');
  const linkedin = linkOfKind(links, 'linkedin');
  return (
    <div className="wrap">
      <footer
        className="site-footer"
        aria-label={t('footer.label')}
        data-testid="site-footer"
        data-parity="footer"
      >
        <p data-testid="footer-copyright">
          {renderCopyright(
            copyrightText?.trim() ? copyrightText : t('footer.copyright'),
            year,
            siteName,
          )}
        </p>
        <ul>
          <li>
            <SiteLink href={localizedPath(locale, '/privacy')} data-testid="footer-privacy">
              {t('footer.privacy')}
            </SiteLink>
          </li>
          {github ? (
            <li>
              <a href={github.url} rel="noopener noreferrer" data-testid="footer-github">
                {t('footer.github')}
              </a>
            </li>
          ) : null}
          {linkedin ? (
            <li>
              <a href={linkedin.url} rel="noopener noreferrer" data-testid="footer-linkedin">
                {t('footer.linkedin')}
              </a>
            </li>
          ) : null}
          {features().rss ? (
            <li>
              <a href="/rss.xml" data-testid="footer-rss">
                {t('footer.rss')}
              </a>
            </li>
          ) : null}
        </ul>
      </footer>
    </div>
  );
}
