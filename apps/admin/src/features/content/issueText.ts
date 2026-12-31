import type { I18n } from '@/i18n/I18nProvider';
import type { ApiResult, FieldIssue, Language } from './contentApi';
import { LIMITS } from './limits';
import { SHOWCASE_LIMITS } from './projectShowcase';

/** The limit of a field named by the API, for "at most N characters". */
const FIELD_LIMITS: Record<string, number> = {
  slug: LIMITS.slug,
  title: LIMITS.title,
  summary: LIMITS.projectSummary,
  body: LIMITS.body,
  fullName: LIMITS.profileName,
  headline: LIMITS.profileHeadline,
  'showcase.availabilityLine': LIMITS.availabilityLine,
  organization: LIMITS.organization,
  role: LIMITS.role,
  description: LIMITS.description,
  achievements: LIMITS.achievement,
  name: LIMITS.skill,
  group: LIMITS.skill,
  'showcase.shortName': SHOWCASE_LIMITS.shortName,
  'showcase.oneLiner': SHOWCASE_LIMITS.oneLiner,
  'showcase.board.title': SHOWCASE_LIMITS.board,
  'showcase.board.where': SHOWCASE_LIMITS.board,
  'showcase.proof.value': SHOWCASE_LIMITS.proofValue,
  'showcase.proof.label': SHOWCASE_LIMITS.proofText,
  'showcase.proof.name': SHOWCASE_LIMITS.proofText,
};

const format = (value: number) => value.toLocaleString('en-US');

/** The text of one error of a 422, in the language of the admin (BR13.3). Nothing of the API text is shown. */
export function issueText(t: I18n['t'], issue: FieldIssue, summaryLimit?: number): string {
  const where =
    issue.line !== null && issue.column !== null
      ? t('content.issue.position', { line: String(issue.line), column: String(issue.column) }) +
        ' '
      : '';
  switch (issue.code) {
    case 'too_long':
      return t('content.issue.tooLong', {
        max: format(
          issue.field === 'summary' && summaryLimit
            ? summaryLimit
            : (FIELD_LIMITS[issue.field] ?? 0),
        ),
      });
    case 'missing_field':
      return t('content.issue.missing');
    case 'slug_locked':
      return t('content.issue.slugLocked');
    case 'component_not_allowed':
      return where + t('content.issue.componentNotAllowed', { component: issue.component ?? '' });
    case 'unclosed_component':
      return where + t('content.issue.unclosed', { component: issue.component ?? '' });
    case 'invalid_attribute':
      return where + t('content.issue.invalidAttribute', { component: issue.component ?? '' });
    case 'external_image':
      return where + t('content.issue.externalImage');
    case 'media_not_found':
      return where + t('content.issue.mediaNotFound');
    default:
      return t('content.issue.invalid');
  }
}

/** The errors of a field (and a language when it has one), in the order the API gave them. */
export function issuesFor(
  issues: readonly FieldIssue[],
  field: string,
  lang?: Language,
): FieldIssue[] {
  return issues.filter(
    (issue) =>
      issue.field === field && (lang === undefined || issue.lang === null || issue.lang === lang),
  );
}

/** The languages that have an error, for the marks on the tabs. */
export function languagesWithIssues(issues: readonly FieldIssue[]): Language[] {
  const found = new Set<Language>();
  for (const issue of issues) {
    if (issue.lang) {
      found.add(issue.lang);
    }
  }
  return [...found];
}

/**
 * The notice for a result that is not `ok` and that the screen does not handle itself (the list screens, the buttons
 * that act on a row). Always one text of the admin's own language (BR13.3).
 */
export function failureText(t: I18n['t'], result: ApiResult<unknown>): string {
  switch (result.kind) {
    case 'conflict':
      return t('content.failure.conflict');
    case 'state':
      return result.code === 'project_deleted'
        ? t('content.failure.projectDeleted')
        : t('content.failure.projectNotDeleted');
    case 'not-found':
      return t('content.failure.gone');
    case 'too-large':
      return t('content.failure.tooLarge');
    case 'rate-limited':
      return t('content.failure.rateLimited');
    case 'invalid':
      return t('content.failure.invalid');
    case 'slug-taken':
      return t('content.failure.slugTaken');
    default:
      return t('content.failure.generic');
  }
}
