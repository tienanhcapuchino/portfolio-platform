import type { Metadata } from 'next';
import { CvAction } from '@/components/pages/CvAction';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { getCvAvailability, getProfilePage } from '@/lib/api/content';
import {
  pick,
  experiencesOf,
  formatMonth,
  skillGroupsOf,
  type ShownExperience,
} from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import type { Locale } from '@/lib/config';
import { resolveLocale, type LocaleParams } from '@/lib/page-data';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(props);
  const t = translator(locale);
  return buildMetadata({
    locale,
    path: '/cv',
    title: t('seo.cv.title'),
    description: t('seo.cv.description'),
    available: ['en', 'vi'],
  });
}

function Entries({
  locale,
  items,
}: {
  readonly locale: Locale;
  readonly items: readonly ShownExperience[];
}) {
  const t = translator(locale);
  return (
    <ol className="timeline">
      {items.map((item) => (
        <li key={`${item.organization}-${item.startMonth}`}>
          <h3>
            {item.role} · {item.organization}
          </h3>
          <p className="muted">
            {formatMonth(item.startMonth)} -{' '}
            {item.endMonth ? formatMonth(item.endMonth) : t('cv.present')}
          </p>
          {item.description ? <p>{item.description}</p> : null}
          {item.achievements.length > 0 ? (
            <ul>
              {item.achievements.map((achievement) => (
                <li key={achievement}>{achievement}</li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

export default async function CvPage(props: LocaleParams) {
  const locale = await resolveLocale(props);
  const t = translator(locale);
  const [page, availability] = await Promise.all([
    getProfilePage('/cv'),
    getCvAvailability('/cv').catch(() => null),
  ]);
  if (page.kind === 'not-found') {
    return <ErrorPage locale={locale} kind="not-found" />;
  }
  const work = experiencesOf(page.data.experiences, 'work', locale);
  const education = experiencesOf(page.data.experiences, 'education', locale);
  const skills = skillGroupsOf(page.data.skills, locale);
  const summary = pick(page.data.profile?.summary, locale);
  const cv = availability?.kind === 'ok' ? availability.data : null;

  return (
    <div className="page" data-testid="cv-page">
      <h1>{t('cv.title')}</h1>
      <p className="muted">{pick(page.data.profile?.fullName, locale)}</p>
      <CvAction locale={locale} availability={cv} testId="cv-page-download" />
      {summary ? (
        <section aria-labelledby="cv-summary">
          <h2 id="cv-summary">{t('cv.summary')}</h2>
          <p>{summary}</p>
        </section>
      ) : null}
      {work.length > 0 ? (
        <section aria-labelledby="cv-experience">
          <h2 id="cv-experience">{t('cv.experience')}</h2>
          <Entries locale={locale} items={work} />
        </section>
      ) : null}
      {education.length > 0 ? (
        <section aria-labelledby="cv-education">
          <h2 id="cv-education">{t('cv.education')}</h2>
          <Entries locale={locale} items={education} />
        </section>
      ) : null}
      {skills.length > 0 ? (
        <section aria-labelledby="cv-skills">
          <h2 id="cv-skills">{t('cv.skills')}</h2>
          {skills.map((group) => (
            <div key={group.group ?? ''}>
              {group.group ? <h3>{group.group}</h3> : null}
              <ul className="tags">
                {group.skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
