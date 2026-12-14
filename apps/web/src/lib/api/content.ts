import type {
  CvAvailability,
  ProfilePage,
  ProjectDetail,
  ProjectSummary,
  SitePageDetail,
} from '@portfolio/api-client';
import { apiFetch, type ApiResult } from '@/lib/api/api-fetch';

/**
 * Every read of content goes through here, and nowhere else calls the API (PD1). The tags of one
 * address are always the same set, so whichever page fetched it first, a change announced for any
 * of its tags refreshes it: profile and CV flags `profile`; the project list `projects` and
 * `sitemap`; a project `project:<slug>` and `projects`; a policy page `pages`, `sitemap` and `page:<slug>` (U6).
 *
 * No `traceparent` is sent: the headers of a fetch are part of its cache key, so a header that
 * differs for each request would make every read a cache miss.
 */
export const PROFILE_TAGS = ['profile'] as const;
export const PROJECT_LIST_TAGS = ['projects', 'sitemap'] as const;
export const pageTags = (slug: string) => ['pages', 'sitemap', `page:${slug}`] as const;
export const projectTags = (slug: string) => [`project:${slug}`, 'projects'] as const;

export const getProfilePage = (route: string): Promise<ApiResult<ProfilePage>> =>
  apiFetch<ProfilePage>('/api/public/profile', { tags: PROFILE_TAGS, route });

export const getProjects = (route: string): Promise<ApiResult<ProjectSummary[]>> =>
  apiFetch<ProjectSummary[]>('/api/public/projects', { tags: PROJECT_LIST_TAGS, route });

export const getProject = (slug: string, route: string): Promise<ApiResult<ProjectDetail>> =>
  apiFetch<ProjectDetail>(`/api/public/projects/${encodeURIComponent(slug)}`, {
    tags: projectTags(slug),
    route,
  });

export const getPage = (slug: string, route: string): Promise<ApiResult<SitePageDetail>> =>
  apiFetch<SitePageDetail>(`/api/public/pages/${encodeURIComponent(slug)}`, {
    tags: pageTags(slug),
    route,
  });

export const getCvAvailability = (route: string): Promise<ApiResult<CvAvailability>> =>
  apiFetch<CvAvailability>('/api/public/cv/availability', { tags: PROFILE_TAGS, route });
