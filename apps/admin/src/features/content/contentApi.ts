import type { components } from '@portfolio/api-client';
import { ADMIN_HEADERS } from '@/features/auth/authApi';
import { createApi } from '@/lib/api';
import type { RuntimeConfig } from '@/lib/config';

type Schemas = components['schemas'];

export type Localized = Schemas['Localized'];
export type ProjectDto = Schemas['ProjectDto'];
export type ProjectListItem = Schemas['ProjectListItem'];
export type ProjectRequest = Schemas['ProjectRequest'];
export type ProjectPage = Schemas['AdminPageOfProjectListItem'];
export type SitePageDto = Schemas['SitePageDto'];
export type SitePageListItem = Schemas['SitePageListItem'];
export type SitePageRequest = Schemas['SitePageRequest'];
export type PublicationDto = Schemas['PublicationDto'];
export type ProfileDto = Schemas['ProfileDto'];
export type ProfileRequest = Schemas['ProfileRequest'];
export type ProfileLinkDto = Schemas['ProfileLinkDto'];
export type ExperienceDto = Schemas['ExperienceDto'];
export type ExperienceRequest = Schemas['ExperienceRequest'];
export type SkillDto = Schemas['SkillDto'];
export type SkillRequest = Schemas['SkillRequest'];
export type SkillPage = Schemas['AdminPageOfSkillDto'];
export type PreviewResponse = Schemas['PreviewResponse'];
export type PreviewError = Schemas['PreviewError'];
export type PublishedProject = Schemas['PublishedResponseOfProjectDto'];
export type PublishedPage = Schemas['PublishedResponseOfSitePageDto'];

export type Language = 'vi' | 'en';

/** One error of a 422, kept with its place (BR1.2, BR4.6). */
export interface FieldIssue {
  field: string;
  code: string;
  lang: Language | null;
  line: number | null;
  column: number | null;
  component: string | null;
  /** More about the error when the API gives it: the pair of braces of `unknown_placeholder` (U11). */
  detail?: string;
}

export interface SlugOwner {
  kind: string;
  id: string;
  title: string;
  location: string;
}

/** What a call to the content endpoints gives back. None of them throws. */
export type ApiResult<T> =
  | { kind: 'ok'; data: T }
  /** 401: the session is over. */
  | { kind: 'unauthenticated' }
  /** 404 `not_found`; `target` names what is gone when the answer says so; `current` is the list of a reorder. */
  | { kind: 'not-found'; target: string | null; current: unknown }
  /** 409 `version_conflict` with the stored item. */
  | { kind: 'conflict'; current: unknown }
  /** 409 `project_deleted` or `project_not_deleted`. */
  | { kind: 'state'; code: 'project_deleted' | 'project_not_deleted' }
  /** 409 `slug_taken` with who holds the slug. */
  | { kind: 'slug-taken'; owner: SlugOwner | null }
  /** 422 (and a 400 about a field) with the errors. */
  | { kind: 'invalid'; errors: FieldIssue[] }
  /** 413: the content is too large. */
  | { kind: 'too-large' }
  /** 429. */
  | { kind: 'rate-limited' }
  /** Anything else: temporary, the owner can try again. */
  | { kind: 'failed' };

export interface Answer {
  response: Response;
  data?: unknown;
  error?: unknown;
}

function fieldOf(value: unknown, name: string): unknown {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)[name]
    : undefined;
}

function issuesOf(error: unknown): FieldIssue[] {
  const list = fieldOf(error, 'errors');
  if (!Array.isArray(list)) {
    return [];
  }
  return list.map((entry) => {
    const lang = fieldOf(entry, 'lang');
    const line = fieldOf(entry, 'line');
    const column = fieldOf(entry, 'column');
    const component = fieldOf(entry, 'component');
    const detail = fieldOf(entry, 'detail');
    return {
      field: String(fieldOf(entry, 'field') ?? ''),
      code: String(fieldOf(entry, 'code') ?? ''),
      lang: lang === 'vi' || lang === 'en' ? lang : null,
      line: typeof line === 'number' ? line : null,
      column: typeof column === 'number' ? column : null,
      component: typeof component === 'string' ? component : null,
      ...(typeof detail === 'string' ? { detail } : {}),
    };
  });
}

function resultOf<T>({ response, data, error }: Answer): ApiResult<T> {
  if (response.status === 204) {
    return { kind: 'ok', data: null as T };
  }
  if (response.ok && typeof data === 'object' && data !== null) {
    return { kind: 'ok', data: data as T };
  }
  // Only an answer of the API counts: a page of a proxy with the same status is a failure.
  const code = fieldOf(error, 'code');
  if (response.status === 401 && typeof code === 'string') {
    return { kind: 'unauthenticated' };
  }
  if (response.status === 404 && code === 'not_found') {
    const target = fieldOf(error, 'target');
    return {
      kind: 'not-found',
      target: typeof target === 'string' ? target : null,
      current: fieldOf(error, 'current'),
    };
  }
  if (response.status === 409 && code === 'version_conflict') {
    return { kind: 'conflict', current: fieldOf(error, 'current') };
  }
  if (response.status === 409 && (code === 'project_deleted' || code === 'project_not_deleted')) {
    return { kind: 'state', code };
  }
  if (response.status === 409 && code === 'slug_taken') {
    const conflict = fieldOf(error, 'conflict');
    return { kind: 'slug-taken', owner: conflict ? (conflict as SlugOwner) : null };
  }
  if (response.status === 413) {
    return { kind: 'too-large' };
  }
  if (response.status === 422 || (response.status === 400 && code === 'validation_failed')) {
    return { kind: 'invalid', errors: issuesOf(error) };
  }
  if (response.status === 429) {
    return { kind: 'rate-limited' };
  }
  return { kind: 'failed' };
}

/** Runs one call of the generated client and turns the answer into an `ApiResult`; it never throws. */
export async function call<T>(request: () => Promise<Answer>): Promise<ApiResult<T>> {
  try {
    return resultOf<T>(await request());
  } catch {
    return { kind: 'failed' };
  }
}

export interface ContentApi {
  listProjects: (page: number, trash: boolean) => Promise<ApiResult<ProjectPage>>;
  getProject: (id: string) => Promise<ApiResult<ProjectDto>>;
  createProject: (body: ProjectRequest) => Promise<ApiResult<ProjectDto>>;
  updateProject: (
    id: string,
    version: number,
    body: ProjectRequest,
  ) => Promise<ApiResult<ProjectDto>>;
  trashProject: (id: string, version: number) => Promise<ApiResult<null>>;
  restoreProject: (id: string, version: number) => Promise<ApiResult<ProjectDto>>;
  eraseProject: (id: string, version: number) => Promise<ApiResult<null>>;
  publishProject: (
    id: string,
    version: number,
    languages: Language[],
  ) => Promise<ApiResult<PublishedProject>>;
  unpublishProject: (
    id: string,
    version: number,
    languages: Language[],
  ) => Promise<ApiResult<PublishedProject>>;
  listPages: () => Promise<ApiResult<SitePageListItem[]>>;
  getPage: (id: string) => Promise<ApiResult<SitePageDto>>;
  updatePage: (
    id: string,
    version: number,
    body: SitePageRequest,
  ) => Promise<ApiResult<SitePageDto>>;
  publishPage: (
    id: string,
    version: number,
    languages: Language[],
  ) => Promise<ApiResult<PublishedPage>>;
  unpublishPage: (
    id: string,
    version: number,
    languages: Language[],
  ) => Promise<ApiResult<PublishedPage>>;
  getProfile: () => Promise<ApiResult<ProfileDto>>;
  updateProfile: (version: number, body: ProfileRequest) => Promise<ApiResult<ProfileDto>>;
  listExperiences: () => Promise<ApiResult<ExperienceDto[]>>;
  createExperience: (body: ExperienceRequest) => Promise<ApiResult<ExperienceDto>>;
  updateExperience: (
    id: string,
    version: number,
    body: ExperienceRequest,
  ) => Promise<ApiResult<ExperienceDto>>;
  deleteExperience: (id: string, version: number) => Promise<ApiResult<null>>;
  reorderExperiences: (
    items: { id: string; version: number }[],
  ) => Promise<ApiResult<ExperienceDto[]>>;
  listSkills: (page: number) => Promise<ApiResult<SkillPage>>;
  createSkill: (body: SkillRequest) => Promise<ApiResult<SkillDto>>;
  updateSkill: (id: string, version: number, body: SkillRequest) => Promise<ApiResult<SkillDto>>;
  deleteSkill: (id: string, version: number) => Promise<ApiResult<null>>;
  preview: (markdown: string) => Promise<ApiResult<PreviewResponse>>;
}

/** The calls of the content endpoints, through the generated client. Every write carries the version in `If-Match`. */
export function createContentApi(
  config: RuntimeConfig,
  origin: string = window.location.origin,
): ContentApi {
  const client = createApi(config, origin);
  const headers = ADMIN_HEADERS;
  const path = (id: string) => ({ id });
  const match = (version: number) => ({ 'If-Match': version });

  return {
    listProjects: (page, trash) =>
      call(() =>
        client.GET('/api/admin/projects', {
          params: { query: { page, state: trash ? 'trash' : 'active' } },
          headers,
        }),
      ),
    getProject: (id) =>
      call(() => client.GET('/api/admin/projects/{id}', { params: { path: path(id) }, headers })),
    createProject: (body) => call(() => client.POST('/api/admin/projects', { body, headers })),
    updateProject: (id, version, body) =>
      call(() =>
        client.PUT('/api/admin/projects/{id}', {
          params: { path: path(id), header: match(version) },
          body,
          headers,
        }),
      ),
    trashProject: (id, version) =>
      call(() =>
        client.DELETE('/api/admin/projects/{id}', {
          params: { path: path(id), header: match(version) },
          headers,
        }),
      ),
    restoreProject: (id, version) =>
      call(() =>
        client.POST('/api/admin/projects/{id}/restore', {
          params: { path: path(id), header: match(version) },
          headers,
        }),
      ),
    eraseProject: (id, version) =>
      call(() =>
        client.DELETE('/api/admin/projects/{id}/permanent', {
          params: { path: path(id), header: match(version) },
          headers,
        }),
      ),
    publishProject: (id, version, languages) =>
      call(() =>
        client.POST('/api/admin/projects/{id}/publish', {
          params: { path: path(id), header: match(version) },
          body: { languages },
          headers,
        }),
      ),
    unpublishProject: (id, version, languages) =>
      call(() =>
        client.POST('/api/admin/projects/{id}/unpublish', {
          params: { path: path(id), header: match(version) },
          body: { languages },
          headers,
        }),
      ),
    listPages: () => call(() => client.GET('/api/admin/pages', { headers })),
    getPage: (id) =>
      call(() => client.GET('/api/admin/pages/{id}', { params: { path: path(id) }, headers })),
    updatePage: (id, version, body) =>
      call(() =>
        client.PUT('/api/admin/pages/{id}', {
          params: { path: path(id), header: match(version) },
          body,
          headers,
        }),
      ),
    publishPage: (id, version, languages) =>
      call(() =>
        client.POST('/api/admin/pages/{id}/publish', {
          params: { path: path(id), header: match(version) },
          body: { languages },
          headers,
        }),
      ),
    unpublishPage: (id, version, languages) =>
      call(() =>
        client.POST('/api/admin/pages/{id}/unpublish', {
          params: { path: path(id), header: match(version) },
          body: { languages },
          headers,
        }),
      ),
    getProfile: () => call(() => client.GET('/api/admin/profile', { headers })),
    updateProfile: (version, body) =>
      call(() =>
        client.PUT('/api/admin/profile', { params: { header: match(version) }, body, headers }),
      ),
    listExperiences: () => call(() => client.GET('/api/admin/experiences', { headers })),
    createExperience: (body) =>
      call(() => client.POST('/api/admin/experiences', { body, headers })),
    updateExperience: (id, version, body) =>
      call(() =>
        client.PUT('/api/admin/experiences/{id}', {
          params: { path: path(id), header: match(version) },
          body,
          headers,
        }),
      ),
    deleteExperience: (id, version) =>
      call(() =>
        client.DELETE('/api/admin/experiences/{id}', {
          params: { path: path(id), header: match(version) },
          headers,
        }),
      ),
    reorderExperiences: (items) =>
      call(() => client.PUT('/api/admin/experiences/order', { body: { items }, headers })),
    listSkills: (page) =>
      call(() => client.GET('/api/admin/skills', { params: { query: { page } }, headers })),
    createSkill: (body) => call(() => client.POST('/api/admin/skills', { body, headers })),
    updateSkill: (id, version, body) =>
      call(() =>
        client.PUT('/api/admin/skills/{id}', {
          params: { path: path(id), header: match(version) },
          body,
          headers,
        }),
      ),
    deleteSkill: (id, version) =>
      call(() =>
        client.DELETE('/api/admin/skills/{id}', {
          params: { path: path(id), header: match(version) },
          headers,
        }),
      ),
    preview: (markdown) =>
      call(() => client.POST('/api/admin/content/preview', { body: { markdown }, headers })),
  };
}
