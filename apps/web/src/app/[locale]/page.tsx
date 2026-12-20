import type { Metadata } from 'next';
import {
  ExperienceTimeline,
  FeaturedProjects,
  Hero,
  MetricsStrip,
  ProductionSystem,
  SkillGroups,
} from '@/components/pages/HomeSections';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { getCvAvailability, getProfilePage, getProjects } from '@/lib/api/content';
import { ApiUnavailableError } from '@/lib/api/api-fetch';
import { LOCALES } from '@/lib/config';
import { pick } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import {
  avatarShareImage,
  profileOrNull,
  resolveLocale,
  siteNameOf,
  type LocaleParams,
} from '@/lib/page-data';
import { buildMetadata, firstParagraph } from '@/lib/seo';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(props);
  const t = translator(locale);
  const page = await profileOrNull('/');
  const name = siteNameOf(page, locale);
  const summary = pick(page?.profile?.summary, locale);
  const headline = pick(page?.profile?.headline, locale);
  return buildMetadata({
    locale,
    path: '/',
    title: headline ? `${name} - ${headline}` : t('seo.home.title', { name }),
    description:
      firstParagraph(summary) ?? summary ?? headline ?? t('seo.home.description', { name }),
    available: LOCALES.filter((language) => pick(page?.profile?.headline, language) !== null),
    image: avatarShareImage(page, locale),
  });
}

export default async function HomePage(props: LocaleParams) {
  const locale = await resolveLocale(props);
  const [page, projects, availability] = await Promise.all([
    getProfilePage('/'),
    getProjects('/').catch((error: unknown) => {
      if (error instanceof ApiUnavailableError) {
        return null;
      }
      throw error;
    }),
    getCvAvailability('/').catch(() => null),
  ]);
  if (page.kind === 'not-found') {
    return <ErrorPage locale={locale} kind="not-found" />;
  }
  const projectList = projects?.kind === 'ok' ? projects.data : [];
  const cv = availability?.kind === 'ok' ? availability.data : null;
  return (
    <div className="page home" data-testid="home-page">
      <Hero
        locale={locale}
        page={page.data}
        availability={cv}
        siteName={siteNameOf(page.data, locale)}
      />
      <MetricsStrip locale={locale} projects={projectList} />
      <ProductionSystem locale={locale} projects={projectList} />
      <FeaturedProjects locale={locale} projects={projectList} />
      <ExperienceTimeline locale={locale} page={page.data} />
      <SkillGroups locale={locale} page={page.data} />
    </div>
  );
}
