import type { Metadata } from 'next';
import {
  ClosingSection,
  ExperienceRoute,
  Hero,
  OffDuty,
  ProofBand,
  SelectedWork,
  ToolGroups,
} from '@/components/pages/HomeSections';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { PersonData } from '@/components/seo/PersonData';
import { getPublicBranding } from '@/lib/api/branding';
import { getCvAvailability, getProfilePage, getProjects } from '@/lib/api/content';
import { ApiUnavailableError } from '@/lib/api/api-fetch';
import { LOCALES } from '@/lib/config';
import { pick } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import {
  cardShareImage,
  profileOrNull,
  resolveLocale,
  siteNameOf,
  type LocaleParams,
} from '@/lib/page-data';
import { buildMetadata, firstParagraph, tabTitle } from '@/lib/seo';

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
    title: headline ? tabTitle(name, headline) : t('seo.home.title', { name }),
    description:
      firstParagraph(summary) ?? summary ?? headline ?? t('seo.home.description', { name }),
    available: LOCALES.filter((language) => pick(page?.profile?.headline, language) !== null),
    image: cardShareImage(page, locale),
  });
}

export default async function HomePage(props: LocaleParams) {
  const locale = await resolveLocale(props);
  const [page, projects, availability, branding] = await Promise.all([
    getProfilePage('/'),
    getProjects('/').catch((error: unknown) => {
      if (error instanceof ApiUnavailableError) {
        return null;
      }
      throw error;
    }),
    getCvAvailability('/').catch(() => null),
    getPublicBranding(locale),
  ]);
  if (page.kind === 'not-found') {
    return <ErrorPage locale={locale} kind="not-found" />;
  }
  const projectList = projects?.kind === 'ok' ? projects.data : [];
  const cv = availability?.kind === 'ok' ? availability.data : null;
  return (
    <div className="page home d w12" data-parity="app" data-testid="home-page">
      <PersonData locale={locale} page={page.data} />
      <Hero
        locale={locale}
        page={page.data}
        availability={cv}
        siteName={siteNameOf(page.data, locale)}
      />
      <ProofBand locale={locale} projects={projectList} />
      <SelectedWork locale={locale} projects={projectList} />
      <ExperienceRoute locale={locale} page={page.data} />
      <ToolGroups locale={locale} page={page.data} projects={projectList} />
      <OffDuty locale={locale} page={page.data} />
      <ClosingSection
        locale={locale}
        availability={cv}
        title={branding?.closingTitle}
        text={branding?.closingText}
      />
    </div>
  );
}
