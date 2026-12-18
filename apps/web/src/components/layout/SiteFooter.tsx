import { renderCopyright } from '@/lib/branding/copyright';
import { features, type Locale } from '@/lib/config';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

export interface SiteFooterProps {
  readonly locale: Locale;
  readonly siteName: string;
  /** The copyright text the owner saved, with `{year}` and `{name}`; empty or missing is the default (BR21.5). */
  readonly copyrightText?: string | null;
}

/**
 * The copyright line is plain text: React escapes it, so markup the owner typed shows as written
 * and never runs (BR25.4). The privacy policy is always linked (PS27); the RSS feed only when it is on (PS16).
 */
export function SiteFooter({ locale, siteName, copyrightText = null }: SiteFooterProps) {
  const t = translator(locale);
  const year = new Date().getUTCFullYear();
  return (
    <footer className="site-footer" aria-label={t('footer.label')} data-testid="site-footer">
      <p data-testid="footer-copyright">{renderCopyright(copyrightText, year, siteName)}</p>
      <ul>
        <li>
          <a href={localizedPath(locale, '/privacy')} data-testid="footer-privacy">
            {t('footer.privacy')}
          </a>
        </li>
        {features().rss ? (
          <li>
            <a href="/rss.xml" data-testid="footer-rss">
              {t('footer.rss')}
            </a>
          </li>
        ) : null}
      </ul>
    </footer>
  );
}
