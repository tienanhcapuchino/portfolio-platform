import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LanguageNotice } from '@/components/layout/LanguageNotice';
import { MarkdownContent } from '@/components/markdown/MarkdownContent';
import { getPage } from '@/lib/api/content';
import { LOCALES } from '@/lib/config';
import { pick } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { resolveLocale, type LocaleParams } from '@/lib/page-data';
import { buildMetadata, firstParagraph } from '@/lib/seo';

const SLUG = 'privacy';

async function load(props: LocaleParams) {
  const locale = await resolveLocale(props);
  const result = await getPage(SLUG, '/privacy');
  if (result.kind === 'not-found') {
    notFound();
  }
  return { locale, page: result.data };
}

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const { locale, page } = await load(props);
  const t = translator(locale);
  const title = pick(page.title, locale);
  return buildMetadata({
    locale,
    path: '/privacy',
    title: title ?? t('privacy.title'),
    description: firstParagraph(pick(page.body, locale)) ?? t('seo.privacy.description'),
    available: LOCALES.filter((language) => pick(page.title, language) !== null),
    noindex: title === null,
  });
}

export default async function PrivacyPage(props: LocaleParams) {
  const { locale, page } = await load(props);
  const t = translator(locale);
  const title = pick(page.title, locale);
  if (title === null) {
    return (
      <div className="page">
        <LanguageNotice
          locale={locale}
          path="/privacy"
          listPath="/"
          existsInOther={LOCALES.some(
            (language) => language !== locale && pick(page.title, language) !== null,
          )}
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
