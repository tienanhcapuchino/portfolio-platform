import type { ProjectSummary } from '@portfolio/api-client';
import type { Locale } from '@/lib/config';
import { pick } from '@/lib/content/localized';
import { cabinetSvg, sysPicSvg } from './pictures';

/** `pic()` of the prototype: the photo of the system when it has one, else the flat drawing of its kind. */
export function ProjectPicture({
  project,
  locale,
  alt = '',
}: {
  readonly project: ProjectSummary;
  readonly locale: Locale;
  readonly alt?: string;
}) {
  const kind = project.showcase?.picture ?? '';
  if (project.cover) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={project.cover.publicPath}
        alt={alt || (alt === '' ? '' : (pick(project.cover.alt, locale) ?? ''))}
        loading="lazy"
        data-kind={kind}
      />
    );
  }
  return (
    <span
      style={{ display: 'contents' }}
      dangerouslySetInnerHTML={{ __html: sysPicSvg(kind, locale) }}
    />
  );
}

/** `leadPic()`: the picture at the head of a card of a featured case; the smart cabinet draws its four cabinets. */
export function LeadPicture({
  project,
  locale,
}: {
  readonly project: ProjectSummary;
  readonly locale: Locale;
}) {
  if (project.slug === 'smart-cabinet') {
    const cabinets = [0, 3, 0, 4]
      .map(
        (n, i) =>
          `<span class="lc" data-st="${n}">${cabinetSvg(locale).replace(/lc-steel/g, 'lc-steel-' + i)}</span>`,
      )
      .join('');
    return (
      <span
        className="pj-pic pj-cab"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: cabinets }}
      />
    );
  }
  return (
    <span
      className="pj-pic"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: sysPicSvg(project.showcase?.picture ?? '', locale) }}
    />
  );
}

/** The picture of the banner of a case study (`.pic` of the prototype): the photo, drawn twice (blurred fill and sharp), or the drawing. */
export function PicturePair({
  project,
  locale,
  title,
}: {
  readonly project: {
    readonly cover?: ProjectSummary['cover'];
    readonly showcase?: ProjectSummary['showcase'];
  };
  readonly locale: Locale;
  readonly title: string;
}) {
  const kind = project.showcase?.picture ?? '';
  if (project.cover) {
    return (
      <div className="pic im">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pd-fill" src={project.cover.publicPath} alt="" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={project.cover.publicPath}
          alt={pick(project.cover.alt, locale) || title}
          loading="lazy"
          data-kind={kind}
        />
      </div>
    );
  }
  return <div className="pic" dangerouslySetInnerHTML={{ __html: sysPicSvg(kind, locale) }} />;
}
