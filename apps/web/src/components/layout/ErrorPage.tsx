import type { Locale } from '@/lib/config';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

export type ErrorKind = 'not-found' | 'unavailable';

export interface ErrorPageProps {
  readonly locale: Locale;
  readonly kind: ErrorKind;
}

/** The 404 and the temporary-failure notice, in the language of the page (PS20, PS24). */
export function ErrorPage({ locale, kind }: ErrorPageProps) {
  const t = translator(locale);
  const missing = kind === 'not-found';
  return (
    <section className="error-page" data-testid={missing ? 'not-found' : 'unavailable'}>
      <p className="error-code" aria-hidden="true">
        {missing ? '404' : '503'}
      </p>
      <h1>{missing ? t('error.notFound.title') : t('error.unavailable.title')}</h1>
      <p>{missing ? t('error.notFound.body') : t('error.unavailable.body')}</p>
      {missing ? (
        <ul>
          <li>
            <a
              className="button button-primary"
              href={localizedPath(locale, '/')}
              data-testid="not-found-home"
            >
              {t('error.notFound.home')}
            </a>
          </li>
          <li>
            <a
              className="button button-secondary"
              href={localizedPath(locale, '/projects')}
              data-testid="not-found-projects"
            >
              {t('error.notFound.projects')}
            </a>
          </li>
        </ul>
      ) : null}
    </section>
  );
}
