import type { Metadata } from 'next';
import { LanguageNotice } from '@/components/layout/LanguageNotice';
import { MarkdownContent } from '@/components/markdown/MarkdownContent';
import { getPage } from '@/lib/api/content';
import { availableLocales, pick } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { avatarShareImage, profileOrNull, resolveLocale, type LocaleParams } from '@/lib/page-data';
import { buildMetadata, firstParagraph } from '@/lib/seo';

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
  return buildMetadata({
    locale,
    path: '/privacy',
    title: title ?? t('privacy.title'),
    description: firstParagraph(pick(page.body, locale)) ?? t('seo.privacy.description'),
    available: availableLocales(page),
    noindex: title === null,
    image: avatarShareImage(await profileOrNull('/privacy'), locale),
  });
}

export default async function PrivacyPage(props: LocaleParams) {
  const { locale, page } = await load(props);
  const t = translator(locale);
  const title = page === null ? null : pick(page.title, locale);
  if (page === null || title === null) {
    return (
      <div className="page">
        <LanguageNotice
          locale={locale}
          path="/privacy"
          listPath="/"
          existsInOther={
            page !== null && availableLocales(page).some((language) => language !== locale)
          }
        />
      </div>
    );
  }
  return (
    <article className="page" data-testid="privacy-page">
      <h1>{title}</h1>
      <p className="muted">{t('privacy.updated', { date: page.updatedAt.slice(0, 10) })}</p>
      {/* `reading`: the narrow reading column; `MarkdownContent` takes no class, so it gets a wrapper. */}
      <div className="reading">
        <MarkdownContent source={pick(page.body, locale)} headingOffset={1} />
      </div>
    </article>
  );
}
