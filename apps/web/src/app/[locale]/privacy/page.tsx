import type { Metadata } from 'next';
import { LanguageNotice } from '@/components/layout/LanguageNotice';
import { MarkdownContent } from '@/components/markdown/MarkdownContent';
import { getPage } from '@/lib/api/content';
import { privacyLocales, formatDay, pick } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import {
  cardShareImage,
  profileOrNull,
  resolveLocale,
  siteNameOf,
  type LocaleParams,
} from '@/lib/page-data';
import { Crumbs } from '@/components/layout/Crumbs';
import { buildMetadata, firstParagraph, tabTitle } from '@/lib/seo';

const SLUG = 'privacy';

async function load(props: LocaleParams) {
  const locale = await resolveLocale(props);
  const result = await getPage(SLUG, '/privacy');
  // A policy page that is a draft in both languages is still a page of the site: the notice, not a 404 (BR2.4, FR1.2).
  return { locale, page: result.kind === 'not-found' ? null : result.data };
}

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const { locale, page } = await load(props);
  const t = translator(locale);
  if (page === null) {
    return buildMetadata({
      locale,
      path: '/privacy',
      title: t('privacy.title'),
      description: t('seo.privacy.description'),
      noindex: true,
    });
  }
  const title = pick(page.title, locale);
  const profile = await profileOrNull('/privacy');
  return buildMetadata({
    locale,
    path: '/privacy',
    title: tabTitle(title ?? t('privacy.title'), siteNameOf(profile, locale)),
    description: firstParagraph(pick(page.body, locale)) ?? t('seo.privacy.description'),
    available: privacyLocales(page),
    noindex: !privacyLocales(page).includes(locale),
    image: cardShareImage(profile, locale),
  });
}

export default async function PrivacyPage(props: LocaleParams) {
  const { locale, page } = await load(props);
  const t = translator(locale);
  const title = page === null ? null : pick(page.title, locale);
  if (page === null || title === null || !privacyLocales(page).includes(locale)) {
    return (
      <div className="page">
        <LanguageNotice
          locale={locale}
          path="/privacy"
          listPath="/"
          existsInOther={
            page !== null && privacyLocales(page).some((language) => language !== locale)
          }
        />
      </div>
    );
  }
  return (
    <article className="page" data-testid="privacy-page">
      <Crumbs locale={locale} trail={[{ label: t('footer.privacy') }]} />
      <div data-parity="app">
        <div className="wrap prose" data-parity="prose">
          <header className="head">
            <span className="eyebrow">{t('privacy.eyebrow')}</span>
            <h1>{title}</h1>
          </header>
          <MarkdownContent source={pick(page.body, locale)} headingOffset={0} />
        </div>
      </div>
      {/* Not in the prototype: a small line in the empty space under the text, so nothing else of the page moves. */}
      <p className="wrap page-updated" data-testid="privacy-updated">
        {t('privacy.updated', { date: formatDay(page.updatedAt, locale) })}
      </p>
    </article>
  );
}
