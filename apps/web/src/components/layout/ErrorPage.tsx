import { Crumbs } from '@/components/layout/Crumbs';
import { ProtoIcon } from '@/components/ui/ProtoIcon';
import type { Locale } from '@/lib/config';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

export type ErrorKind = 'not-found' | 'unavailable';

export interface ErrorPageProps {
  readonly locale: Locale;
  readonly kind: ErrorKind;
}

/**
 * The 404 and the temporary-failure notice, in the language of the page (PS20, PS24). The 404 is the page of the prototype v7: a
 * strip with the way back, a big 404 whose middle digit is the accent colour, one line and two buttons. Its words are those of the
 * prototype in both languages (they are the voice of the site, not content of the admin).
 */
export function ErrorPage({ locale, kind }: ErrorPageProps) {
  const t = translator(locale);
  if (kind === 'not-found') {
    return (
      <>
        <Crumbs locale={locale} trail={[{ label: t('error.notFound.crumb') }]} />
        <div data-parity="app">
          <div className="wrap">
            <div className="nf" data-testid="not-found" data-parity="not-found">
              <span className="n">
                4<i>0</i>4
              </span>
              <h1>{t('error.notFound.title')}</h1>
              <p>{t('error.notFound.body')}</p>
              <div className="cta">
                <a
                  className="btn primary"
                  href={localizedPath(locale, '/')}
                  data-testid="not-found-home"
                >
                  <ProtoIcon name="home" />
                  {t('error.notFound.home')}
                </a>
                <a
                  className="btn"
                  href={localizedPath(locale, '/projects')}
                  data-testid="not-found-projects"
                >
                  <ProtoIcon name="grid" />
                  {t('error.notFound.projects')}
                </a>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }
  return (
    <section className="error-page" data-testid="unavailable">
      <p className="error-code" aria-hidden="true">
        503
      </p>
      <h1>{t('error.unavailable.title')}</h1>
      <p>{t('error.unavailable.body')}</p>
    </section>
  );
}
