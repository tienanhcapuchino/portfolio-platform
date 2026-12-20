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
import { features, type Locale } from '@/lib/config';
import { localizedPath } from '@/lib/locale-path';
import { avatarShareImage, profileOrNull, resolveLocale, type LocaleParams } from '@/lib/page-data';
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
    image: avatarShareImage(await profileOrNull('/cv'), locale),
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
          {item.hideDates ? null : (
            <p className="muted">
              {formatMonth(item.startMonth)} -{' '}
              {item.endMonth ? formatMonth(item.endMonth) : t('cv.present')}
            </p>
          )}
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
  const fullName = pick(page.data.profile?.fullName, locale);

  return (
    <div className="page" data-testid="cv-page">
      {/* `page-header`: title and name on the left, the download on the right from 640px. */}
      <header className="page-header">
        <h1>{t('cv.title')}</h1>
        {fullName ? <p className="muted">{fullName}</p> : null}
        <CvAction locale={locale} availability={cv} testId="cv-page-download" />
      </header>
      {/* A `div`, not a `p`: the colour of links in paragraphs would hide the text of the button. */}
      {features().contact ? (
        <div>
          <a
            className="button button-primary"
            href={localizedPath(locale, '/contact')}
            data-testid="cv-contact"
          >
            {t('home.hero.contact')}
          </a>
        </div>
      ) : null}
      {summary ? (
        <section className="reveal" aria-labelledby="cv-summary">
          <h2 id="cv-summary">{t('cv.summary')}</h2>
          <p>{summary}</p>
        </section>
      ) : null}
      {work.length > 0 ? (
        <section className="reveal" aria-labelledby="cv-experience">
          <h2 id="cv-experience">{t('cv.experience')}</h2>
          <Entries locale={locale} items={work} />
        </section>
      ) : null}
      {education.length > 0 ? (
        <section className="reveal" aria-labelledby="cv-education">
          <h2 id="cv-education">{t('cv.education')}</h2>
          <Entries locale={locale} items={education} />
        </section>
      ) : null}
      {skills.length > 0 ? (
        <section className="reveal" aria-labelledby="cv-skills">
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
