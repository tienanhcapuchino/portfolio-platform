import type { ProjectSummary } from '@portfolio/api-client';

/**
 * The one order of the projects: the list page, the command palette and the links to the project before and after follow it.
 * First the three cases of the home page, in the order the owner set (`homeCaseOrder`); then the others, newest first by the
 * month the work started, a project without a period last.
 */
export function orderProjects<T extends ProjectSummary>(projects: readonly T[]) {
  const featured = projects
    .filter((project) => project.showcase?.homeCaseOrder != null)
    .sort((a, b) => (a.showcase?.homeCaseOrder ?? 0) - (b.showcase?.homeCaseOrder ?? 0))
    .slice(0, 3);
  const newestFirst = [...projects].sort((left, right) =>
    (right.period?.start ?? '').localeCompare(left.period?.start ?? ''),
  );
  const ordered = [...featured, ...newestFirst.filter((project) => !featured.includes(project))];
  return { featured, newestFirst, ordered };
}
