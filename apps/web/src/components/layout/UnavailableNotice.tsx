import type { Locale } from '@/lib/config';
import { UNAVAILABLE } from '@/lib/i18n/unavailable';

/** The temporary-failure notice, in the language of the page (PS20). */
export function UnavailableNotice({ locale }: { readonly locale: Locale }) {
  return (
    <section className="error-page" data-testid="unavailable">
      <p className="error-code" aria-hidden="true">
        503
      </p>
      <h1>{UNAVAILABLE[locale].title}</h1>
      <p>{UNAVAILABLE[locale].body}</p>
    </section>
  );
}
