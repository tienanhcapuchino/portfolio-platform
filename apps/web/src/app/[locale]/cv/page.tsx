import type { Metadata } from 'next';
import { AvailabilityLine } from '@/components/pages/AvailabilityLine';
import { RoleRows, type RoleRowData } from '@/components/pages/RoleRows';
import { ProtoIcon } from '@/components/ui/ProtoIcon';
import { CvAction } from '@/components/pages/CvAction';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { SiteLink } from '@/components/ui/SiteLink';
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
  cardShareImage,
  profileOrNull,
  resolveLocale,
  siteNameOf,
  type LocaleParams,
} from '@/lib/page-data';
import { buildMetadata, tabTitle } from '@/lib/seo';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(props);
  const t = translator(locale);
  const profile = await profileOrNull('/cv');
  return buildMetadata({
    locale,
    path: '/cv',
    title: tabTitle(t('seo.cv.title'), siteNameOf(profile, locale)),
    description: t('seo.cv.description', { name: siteNameOf(profile, locale) }),
    available: ['en', 'vi'],
    image: cardShareImage(profile, locale),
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
  return `${formatMonth(item.startMonth)} – ${item.endMonth ? formatMonth(item.endMonth) : t('home.exp.present')}`;
}

function rowsOf(locale: Locale, items: readonly ShownExperience[]): RoleRowData[] {
  return items.map((item) => ({
    key: `${item.organization}-${item.startMonth}`,
    when: periodOf(locale, item),
    current: item.hideDates && item.endMonth === null,
    role: item.role,
    organization: item.organization,
    description: item.description,
    achievements: item.achievements,
  }));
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
  const availabilityLine = pick(page.data.profile?.showcase?.availabilityLine, locale);

  const nameLines = fullName ? fullName.trim().split(/\s+/) : [];
  const cut = Math.ceil(nameLines.length / 2);

  return (
    <div className="page cv" data-testid="cv-page">
      <div className="wrap" data-parity="app">
        <header className="head cvbar" data-parity="cv-head">
          <div>
            <span className="eyebrow">{t('cv.eyebrow')}</span>
            <h1 style={{ fontSize: 'clamp(2.4rem,1rem + 6vw,6rem)' }}>
              {nameLines.length >= 3 ? (
                <>
                  {nameLines.slice(0, cut).join(' ')}
                  <br />
                  {nameLines.slice(cut).join(' ')}
                </>
              ) : (
                (fullName ?? t('cv.title'))
              )}
            </h1>
            {role ? (
              <p
                data-testid="cv-role-line"
                style={{ marginTop: '1rem', fontWeight: 700, color: 'var(--text)' }}
              >
                {role}
              </p>
            ) : null}
            <AvailabilityLine text={availabilityLine} />
          </div>
          <CvAction locale={locale} availability={cv} testId="cv-page-download" />
        </header>
        {work.length > 0 || education.length > 0 || skills.length > 0 ? (
          <div className="sheetcv" data-parity="cv-sheet">
            {work.length > 0 ? (
              <>
                <h2>{t('cv.experience')}</h2>
                <RoleRows rows={rowsOf(locale, work)} currentLabel={t('cv.current')} />
              </>
            ) : null}
            {education.length > 0 ? (
              <>
                <h2>{t('cv.education')}</h2>
                <div className="roles">
                  {education.map((item) => (
                    <div className="role-row" key={`${item.organization}-${item.startMonth}`}>
                      <div style={{ padding: '1.5rem 0' }}>
                        <span className="when">{periodOf(locale, item)}</span>
                        <h3 className="edu">
                          {item.role}
                          <span
                            style={{
                              display: 'block',
                              fontSize: '.5em',
                              fontWeight: 600,
                              color: 'var(--muted)',
                              marginTop: '.5rem',
                            }}
                          >
                            {item.organization}
                          </span>
                        </h3>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            {skills.length > 0 ? (
              <>
                <h2>{t('cv.skills')}</h2>
                <div className="peg rv in">
                  {skills.map((group) => (
                    <div className="shelf" key={group.group ?? ''}>
                      {group.group ? <h3>{group.group}</h3> : null}
                      <ul className="tags">
                        {group.skills.map((skill) => (
                          <li key={skill}>{skill}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        ) : null}
        {features().contact ? (
          <div className="cta" style={{ margin: '2.5rem 0 0' }} data-parity="cv-cta">
            <SiteLink
              className="btn primary"
              href={localizedPath(locale, '/contact')}
              data-testid="cv-contact"
            >
              <ProtoIcon name="mail" />
              {t('cv.contactMe')}
            </SiteLink>
          </div>
        ) : null}
      </div>
    </div>
  );
}
