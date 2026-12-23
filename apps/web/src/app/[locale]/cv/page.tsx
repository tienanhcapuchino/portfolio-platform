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
import {
  avatarShareImage,
  profileOrNull,
  resolveLocale,
  siteNameOf,
  type LocaleParams,
} from '@/lib/page-data';
import { Crumbs } from '@/components/layout/Crumbs';
import { buildMetadata, tabTitle } from '@/lib/seo';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(props);
  const t = translator(locale);
  const profile = await profileOrNull('/cv');
  return buildMetadata({
    locale,
    path: '/cv',
    title: tabTitle(t('seo.cv.title'), siteNameOf(profile, locale)),
    description: t('seo.cv.description'),
    available: ['en', 'vi'],
    image: avatarShareImage(profile, locale),
  });
}

/** Work and freelance, the newest first (the API gives them by kind). */
function byStartDesc(items: readonly ShownExperience[]): ShownExperience[] {
  return [...items].sort((left, right) => right.startMonth.localeCompare(left.startMonth));
}

function periodOf(locale: Locale, item: ShownExperience): string | null {
  if (item.hideDates) {
    return null;
  }
  const t = translator(locale);
  return `${formatMonth(item.startMonth)} – ${item.endMonth ? formatMonth(item.endMonth) : t('cv.present')}`;
}

function RoleBody({ item }: { readonly item: ShownExperience }) {
  return (
    <>
      {item.description ? <p>{item.description}</p> : null}
      {item.achievements.length > 0 ? (
        <ul>
          {item.achievements.map((achievement) => (
            <li key={achievement}>{achievement}</li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

/** The jobs as an accordion: a native `details` per role, the current one open, with a label. No script. */
function Roles({
  locale,
  items,
}: {
  readonly locale: Locale;
  readonly items: readonly ShownExperience[];
}) {
  const t = translator(locale);
  return (
    <div className="cv-roles" data-testid="cv-roles">
      {items.map((item) => {
        const current = item.endMonth === null;
        const period = periodOf(locale, item);
        const hasBody = item.description !== null || item.achievements.length > 0;
        return (
          <details
            key={`${item.organization}-${item.startMonth}`}
            className="cv-role"
            open={current}
            data-testid="cv-role"
          >
            <summary>
              {period || current ? (
                <span className="cv-when">
                  {period}
                  {current ? <b className="cv-now">{t('cv.current')}</b> : null}
                </span>
              ) : null}
              <h3>
                <span className="cv-role-name">{item.role}</span>
                <span className="cv-org">{item.organization}</span>
              </h3>
              <i className="cv-pm" aria-hidden="true" />
            </summary>
            {hasBody ? (
              <div className="cv-role-body">
                <RoleBody item={item} />
              </div>
            ) : null}
          </details>
        );
      })}
    </div>
  );
}

function Education({
  locale,
  items,
}: {
  readonly locale: Locale;
  readonly items: readonly ShownExperience[];
}) {
  return (
    <ol className="cv-edu">
      {items.map((item) => {
        const period = periodOf(locale, item);
        return (
          <li key={`${item.organization}-${item.startMonth}`}>
            {period ? <span className="cv-when">{period}</span> : null}
            <h3>
              <span className="cv-role-name">{item.role}</span>
              <span className="cv-org">{item.organization}</span>
            </h3>
            <RoleBody item={item} />
          </li>
        );
      })}
    </ol>
  );
}

/** The name on two lines, as large type: the first half of the words, a break, the rest. */
function NameLines({ name }: { readonly name: string }) {
  const words = name.trim().split(/\s+/);
  if (words.length < 3) {
    return <>{name}</>;
  }
  const cut = Math.ceil(words.length / 2);
  return (
    <>
      {words.slice(0, cut).join(' ')} <br />
      {words.slice(cut).join(' ')}
    </>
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
  const work = byStartDesc([
    ...experiencesOf(page.data.experiences, 'work', locale),
    ...experiencesOf(page.data.experiences, 'freelance', locale),
  ]);
  const education = experiencesOf(page.data.experiences, 'education', locale);
  const skills = skillGroupsOf(page.data.skills, locale);
  const cv = availability?.kind === 'ok' ? availability.data : null;
  const fullName = pick(page.data.profile?.fullName, locale);
  const role = pick(page.data.profile?.headline, locale);

  return (
    <div className="page cv" data-testid="cv-page">
      <Crumbs locale={locale} trail={[{ label: t('nav.cv') }]} />
      {/* `page-header`: the eyebrow, the name and the role on the left, the download on the right from 640px. */}
      <header className="page-header cv-head">
        <div>
          <span className="eyebrow">{t('cv.eyebrow')}</span>
          <h1>{fullName ? <NameLines name={fullName} /> : t('cv.title')}</h1>
          {role ? (
            <p className="cv-role-line" data-testid="cv-role-line">
              {role}
            </p>
          ) : null}
        </div>
        <CvAction locale={locale} availability={cv} testId="cv-page-download" />
      </header>
      {work.length > 0 || education.length > 0 || skills.length > 0 ? (
        <div className="cv-sheet">
          {work.length > 0 ? (
            <section className="reveal" aria-labelledby="cv-experience">
              <h2 id="cv-experience">{t('cv.experience')}</h2>
              <Roles locale={locale} items={work} />
            </section>
          ) : null}
          {education.length > 0 ? (
            <section className="reveal" aria-labelledby="cv-education">
              <h2 id="cv-education">{t('cv.education')}</h2>
              <Education locale={locale} items={education} />
            </section>
          ) : null}
          {skills.length > 0 ? (
            <section className="reveal" aria-labelledby="cv-skills">
              <h2 id="cv-skills">{t('cv.skills')}</h2>
              <div className="cv-peg">
                {skills.map((group) => (
                  <div className="cv-shelf" key={group.group ?? ''}>
                    {group.group ? <h3>{group.group}</h3> : null}
                    <ul className="tags">
                      {group.skills.map((skill) => (
                        <li key={skill}>{skill}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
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
    </div>
  );
}
