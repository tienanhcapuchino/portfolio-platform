import type { Locale } from '@/lib/config';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

export interface TagFilterProps {
  readonly locale: Locale;
  readonly tags: readonly string[];
  readonly selected: string | null;
}

/** Filter of the project list by tag: plain links to `?tag=`, so it needs no script (PS-TagFilter). */
export function TagFilter({ locale, tags, selected }: TagFilterProps) {
  const t = translator(locale);
  if (tags.length === 0) {
    return null;
  }
  const base = localizedPath(locale, '/projects');
  return (
    <nav aria-label={t('projects.filter.label')} className="tag-filter" data-testid="tag-filter">
      <ul className="tags">
        <li>
          <a
            href={base}
            aria-current={selected === null ? 'true' : undefined}
            data-active={selected === null}
            data-testid="tag-all"
          >
            {t('projects.filter.all')}
          </a>
        </li>
        {tags.map((tag) => {
          const active = tag === selected;
          return (
            <li key={tag}>
              <a
                href={active ? base : `${base}?tag=${encodeURIComponent(tag)}`}
                aria-current={active ? 'true' : undefined}
                data-active={active}
                data-testid={`tag-${tag}`}
              >
                {tag}
                {active ? (
                  <span className="sr-only"> ({t('projects.filter.selected')})</span>
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
