import { HttpResponse, http } from 'msw';
import type { components } from '@portfolio/api-client';
import { SESSION_BODY, SESSION_URL, problem, server } from '../support/server';

type S = components['schemas'];

export const BASE = '*/api/admin';

export const uuid = (index: number) => `00000000-0000-7000-8000-${String(index).padStart(12, '0')}`;

export const loc = (en: string | null, vi: string | null = en) => ({ en, vi });

export function project(index: number, over: Partial<S['ProjectDto']> = {}): S['ProjectDto'] {
  return {
    id: uuid(100 + index),
    slug: `project-${index}`,
    title: loc(`Project ${index}`, `Dự án ${index}`),
    summary: loc(`Summary ${index}`, `Tóm tắt ${index}`),
    body: loc(`Body ${index}`, `Nội dung ${index}`),
    publication: { vi: 'draft', en: 'draft', viFirstPublishedAt: null, enFirstPublishedAt: null },
    coverMediaId: null,
    deletedAt: null,
    version: 1,
    updatedAt: '2026-12-12T10:00:00Z',
    featured: false,
    repositoryUrl: null,
    demoUrl: null,
    metrics: [],
    tags: [],
    productionSystem: { scale: null, architecture: null, tradeOffs: null, measuredResults: null },
    ...over,
  };
}

/** What a save stores of the facts: a part the request leaves out stays as it is, an empty link clears it. */
function factsOfRequest(body: S['ProjectRequest'], found: S['ProjectDto']) {
  return {
    featured: body.featured ?? found.featured,
    repositoryUrl:
      body.repositoryUrl === undefined ? found.repositoryUrl : body.repositoryUrl || null,
    demoUrl: body.demoUrl === undefined ? found.demoUrl : body.demoUrl || null,
    metrics: (body.metrics ?? found.metrics) as S['ProjectDto']['metrics'],
    tags: body.tags ?? found.tags,
    productionSystem: body.productionSystem ?? found.productionSystem,
    caseTitle: body.caseTitle ?? found.caseTitle,
    caseLead: body.caseLead ?? found.caseLead,
    place: body.place ?? found.place,
    period: body.period ?? found.period,
    flowScenario: body.clearFlowScenario ? null : (body.flowScenario ?? found.flowScenario),
  };
}

export const published = (over: Partial<S['PublicationDto']> = {}): S['PublicationDto'] => ({
  vi: 'published',
  en: 'published',
  viFirstPublishedAt: '2026-12-01T00:00:00Z',
  enFirstPublishedAt: '2026-12-01T00:00:00Z',
  ...over,
});

export function page(index: number, over: Partial<S['SitePageDto']> = {}): S['SitePageDto'] {
  return {
    id: uuid(200 + index),
    slug: index === 1 ? 'privacy' : 'terms',
    title: loc(index === 1 ? 'Privacy' : 'Terms', index === 1 ? 'Riêng tư' : 'Điều khoản'),
    body: loc(`Policy ${index}`, `Chính sách ${index}`),
    publication: { vi: 'draft', en: 'draft', viFirstPublishedAt: null, enFirstPublishedAt: null },
    version: 1,
    updatedAt: '2026-12-12T10:00:00Z',
    ...over,
  };
}

export function experience(
  index: number,
  over: Partial<S['ExperienceDto']> = {},
): S['ExperienceDto'] {
  return {
    id: uuid(300 + index),
    kind: 'work',
    organization: loc(`Company ${index}`, `Công ty ${index}`),
    role: loc(`Engineer ${index}`, `Kỹ sư ${index}`),
    startMonth: '2020-01',
    endMonth: null,
    description: loc('', ''),
    achievements: [],
    hideDates: false,
    displayOrder: index,
    version: 1,
    ...over,
  };
}

export function skill(index: number, over: Partial<S['SkillDto']> = {}): S['SkillDto'] {
  return {
    id: uuid(400 + index),
    name: loc(`Skill ${index}`, `Kỹ năng ${index}`),
    group: loc('Backend', 'Hệ thống'),
    displayOrder: index,
    version: 1,
    ...over,
  };
}

export const profile = (over: Partial<S['ProfileDto']> = {}): S['ProfileDto'] => ({
  id: uuid(1),
  fullName: loc('Tien Anh', 'Tiến Anh'),
  headline: loc('Backend', 'Backend'),
  summary: loc('About me', 'Về tôi'),
  links: [{ kind: 'github', label: 'GH', url: 'https://github.com/x', displayOrder: 0 }],
  avatarMediaId: null,
  version: 1,
  ...over,
});

const listItem = (p: S['ProjectDto']): S['ProjectListItem'] => ({
  id: p.id,
  slug: p.slug,
  title: p.title.en ?? p.title.vi ?? p.slug,
  titleVi: p.title.vi,
  titleEn: p.title.en,
  publication: p.publication,
  deletedAt: p.deletedAt,
  version: p.version,
});

export function conflictBody(current: unknown) {
  return HttpResponse.json(
    {
      type: 'urn:portfolio:error:version_conflict',
      title: 'version_conflict',
      status: 409,
      code: 'version_conflict',
      traceId: 't',
      current,
    },
    { status: 409, headers: { 'content-type': 'application/problem+json' } },
  );
}

export function invalidBody(errors: unknown[], status = 422) {
  return HttpResponse.json(
    {
      type: 'urn:portfolio:error:validation_failed',
      title: 'validation_failed',
      status,
      code: 'validation_failed',
      traceId: 't',
      errors,
    },
    { status, headers: { 'content-type': 'application/problem+json' } },
  );
}

export interface FakeContent {
  projects: S['ProjectDto'][];
  pages: S['SitePageDto'][];
  profile: S['ProfileDto'];
  experiences: S['ExperienceDto'][];
  skills: S['SkillDto'][];
  calls: string[];
  /** The `If-Match` of the last write. */
  match: (string | null)[];
  bodies: unknown[];
}

const PAGE_SIZE = 20;

/**
 * A signed in API for the content screens, with every list kept in memory. `calls` names each request, `match` the
 * `If-Match` of each write, `bodies` the JSON of each write. A write with another version than the stored one is a 409.
 */
export function fakeContent(initial: Partial<FakeContent> = {}): FakeContent {
  const state: FakeContent = {
    projects: [],
    pages: [],
    profile: profile(),
    experiences: [],
    skills: [],
    calls: [],
    match: [],
    bodies: [],
    ...initial,
  };
  const versionOf = (request: Request) => Number(request.headers.get('if-match'));
  const record = async (label: string, request: Request, withBody = true) => {
    state.calls.push(label);
    state.match.push(request.headers.get('if-match'));
    if (withBody) {
      state.bodies.push(
        await request
          .clone()
          .json()
          .catch(() => null),
      );
    }
  };

  server.use(
    http.get(SESSION_URL, () => HttpResponse.json(SESSION_BODY)),

    http.get(`${BASE}/projects`, ({ request }) => {
      const url = new URL(request.url);
      const pageNumber = Number(url.searchParams.get('page') ?? '1');
      const trash = url.searchParams.get('state') === 'trash';
      state.calls.push(`list-projects ${trash ? 'trash' : 'active'} ${pageNumber}`);
      const rows = state.projects.filter((p) => (p.deletedAt !== null) === trash);
      return HttpResponse.json({
        items: rows.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE).map(listItem),
        page: pageNumber,
        pageSize: PAGE_SIZE,
        total: rows.length,
      });
    }),
    http.post(`${BASE}/projects`, async ({ request }) => {
      await record('create-project', request);
      const body = state.bodies.at(-1) as S['ProjectRequest'];
      const created = project(state.projects.length + 1, {
        slug: body.slug ?? 'x',
        title: body.title ?? loc(null, null),
        summary: body.summary ?? loc(null, null),
        body: body.body ?? loc(null, null),
      });
      state.projects.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
    http.get(`${BASE}/projects/:id`, ({ params }) => {
      state.calls.push(`get-project ${String(params.id)}`);
      const found = state.projects.find((p) => p.id === params.id);
      return found ? HttpResponse.json(found) : problem(404, 'not_found');
    }),
    http.put(`${BASE}/projects/:id`, async ({ params, request }) => {
      await record(`update-project ${String(params.id)}`, request);
      const found = state.projects.find((p) => p.id === params.id);
      if (!found) return problem(404, 'not_found');
      if (found.deletedAt) return problem(409, 'project_deleted');
      if (versionOf(request) !== found.version) return conflictBody(found);
      const body = state.bodies.at(-1) as S['ProjectRequest'];
      Object.assign(found, {
        slug: body.slug ?? found.slug,
        title: body.title ?? found.title,
        summary: body.summary ?? found.summary,
        body: body.body ?? found.body,
        coverMediaId: body.coverMediaId,
        ...factsOfRequest(body, found),
        version: found.version + 1,
      });
      return HttpResponse.json(found);
    }),
    http.delete(`${BASE}/projects/:id/permanent`, async ({ params, request }) => {
      await record(`erase-project ${String(params.id)}`, request, false);
      const index = state.projects.findIndex((p) => p.id === params.id);
      if (index < 0) return problem(404, 'not_found');
      if (versionOf(request) !== state.projects[index]!.version)
        return conflictBody(state.projects[index]);
      if (!state.projects[index]!.deletedAt) return problem(409, 'project_not_deleted');
      state.projects.splice(index, 1);
      return new HttpResponse(null, { status: 204 });
    }),
    http.delete(`${BASE}/projects/:id`, async ({ params, request }) => {
      await record(`trash-project ${String(params.id)}`, request, false);
      const found = state.projects.find((p) => p.id === params.id);
      if (!found) return problem(404, 'not_found');
      if (versionOf(request) !== found.version) return conflictBody(found);
      found.deletedAt = '2026-12-13T09:00:00Z';
      found.version += 1;
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${BASE}/projects/:id/restore`, async ({ params, request }) => {
      await record(`restore-project ${String(params.id)}`, request, false);
      const found = state.projects.find((p) => p.id === params.id);
      if (!found) return problem(404, 'not_found');
      if (versionOf(request) !== found.version) return conflictBody(found);
      found.deletedAt = null;
      found.version += 1;
      return HttpResponse.json(found);
    }),
    http.post(`${BASE}/projects/:id/publish`, async ({ params, request }) => {
      await record(`publish-project ${String(params.id)}`, request);
      const found = state.projects.find((p) => p.id === params.id);
      if (!found) return problem(404, 'not_found');
      if (versionOf(request) !== found.version) return conflictBody(found);
      const languages = (state.bodies.at(-1) as { languages: string[] }).languages;
      const publication = { ...found.publication };
      for (const language of languages) {
        if (language === 'vi') {
          publication.vi = 'published';
          publication.viFirstPublishedAt ??= '2026-12-13T09:00:00Z';
        } else {
          publication.en = 'published';
          publication.enFirstPublishedAt ??= '2026-12-13T09:00:00Z';
        }
      }
      found.publication = publication;
      found.version += 1;
      return HttpResponse.json({
        item: found,
        warnings: languages.length === 1 ? ['missing_translation'] : [],
      });
    }),
    http.post(`${BASE}/projects/:id/unpublish`, async ({ params, request }) => {
      await record(`unpublish-project ${String(params.id)}`, request);
      const found = state.projects.find((p) => p.id === params.id);
      if (!found) return problem(404, 'not_found');
      if (versionOf(request) !== found.version) return conflictBody(found);
      const languages = (state.bodies.at(-1) as { languages: string[] }).languages;
      found.publication = {
        ...found.publication,
        ...(languages.includes('vi') ? { vi: 'draft' } : {}),
        ...(languages.includes('en') ? { en: 'draft' } : {}),
      };
      found.version += 1;
      return HttpResponse.json({ item: found, warnings: [] });
    }),

    http.get(`${BASE}/pages`, () => {
      state.calls.push('list-pages');
      return HttpResponse.json(
        state.pages.map((p) => ({
          id: p.id,
          slug: p.slug,
          title: p.title.en ?? '',
          publication: p.publication,
          version: p.version,
        })),
      );
    }),
    http.get(`${BASE}/pages/:id`, ({ params }) => {
      const found = state.pages.find((p) => p.id === params.id);
      return found ? HttpResponse.json(found) : problem(404, 'not_found');
    }),
    http.put(`${BASE}/pages/:id`, async ({ params, request }) => {
      await record(`update-page ${String(params.id)}`, request);
      const found = state.pages.find((p) => p.id === params.id);
      if (!found) return problem(404, 'not_found');
      if (versionOf(request) !== found.version) return conflictBody(found);
      const body = state.bodies.at(-1) as S['SitePageRequest'];
      Object.assign(found, { title: body.title, body: body.body, version: found.version + 1 });
      return HttpResponse.json(found);
    }),
    http.post(`${BASE}/pages/:id/publish`, async ({ params, request }) => {
      await record(`publish-page ${String(params.id)}`, request);
      const found = state.pages.find((p) => p.id === params.id);
      if (!found) return problem(404, 'not_found');
      if (versionOf(request) !== found.version) return conflictBody(found);
      const languages = (state.bodies.at(-1) as { languages: string[] }).languages;
      found.publication = {
        ...found.publication,
        ...(languages.includes('vi')
          ? { vi: 'published', viFirstPublishedAt: '2026-12-13T09:00:00Z' }
          : {}),
        ...(languages.includes('en')
          ? { en: 'published', enFirstPublishedAt: '2026-12-13T09:00:00Z' }
          : {}),
      };
      found.version += 1;
      return HttpResponse.json({ item: found, warnings: [] });
    }),

    http.get(`${BASE}/profile`, () => HttpResponse.json(state.profile)),
    http.put(`${BASE}/profile`, async ({ request }) => {
      await record('update-profile', request);
      if (versionOf(request) !== state.profile.version) return conflictBody(state.profile);
      const body = state.bodies.at(-1) as S['ProfileRequest'];
      state.profile = {
        ...state.profile,
        fullName: body.fullName ?? state.profile.fullName,
        headline: body.headline ?? state.profile.headline,
        summary: body.summary ?? state.profile.summary,
        statement: body.statement ?? state.profile.statement,
        hobbies: body.hobbies ?? state.profile.hobbies,
        links: body.links ?? [],
        avatarMediaId: body.avatarMediaId,
        version: state.profile.version + 1,
      };
      return HttpResponse.json(state.profile);
    }),

    http.get(`${BASE}/experiences`, () => {
      state.calls.push('list-experiences');
      return HttpResponse.json(state.experiences);
    }),
    http.put(`${BASE}/experiences/order`, async ({ request }) => {
      await record('reorder-experiences', request);
      const items = (state.bodies.at(-1) as { items: { id: string; version: number }[] }).items;
      const stale = items.some(
        (i) => state.experiences.find((e) => e.id === i.id)?.version !== i.version,
      );
      if (stale || items.length !== state.experiences.length)
        return conflictBody(state.experiences);
      state.experiences = items.map((item, position) => {
        const found = state.experiences.find((e) => e.id === item.id)!;
        return { ...found, displayOrder: position, version: found.version + 1 };
      });
      return HttpResponse.json(state.experiences);
    }),
    http.post(`${BASE}/experiences`, async ({ request }) => {
      await record('create-experience', request);
      const body = state.bodies.at(-1) as S['ExperienceRequest'];
      const created = experience(state.experiences.length + 1, {
        kind: body.kind ?? 'Work',
        organization: body.organization ?? loc(null, null),
        role: body.role ?? loc(null, null),
        startMonth: body.startMonth ?? '2020-01',
        endMonth: body.endMonth,
        description: body.description ?? loc(null, null),
        achievements: body.achievements ?? [],
      });
      state.experiences.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
    http.put(`${BASE}/experiences/:id`, async ({ params, request }) => {
      await record(`update-experience ${String(params.id)}`, request);
      const found = state.experiences.find((e) => e.id === params.id);
      if (!found) return problem(404, 'not_found');
      if (versionOf(request) !== found.version) return conflictBody(found);
      const body = state.bodies.at(-1) as S['ExperienceRequest'];
      Object.assign(found, {
        organization: body.organization,
        role: body.role,
        startMonth: body.startMonth,
        endMonth: body.endMonth,
        hideDates: body.hideDates ?? found.hideDates,
        version: found.version + 1,
      });
      return HttpResponse.json(found);
    }),
    http.delete(`${BASE}/experiences/:id`, async ({ params, request }) => {
      await record(`delete-experience ${String(params.id)}`, request, false);
      const index = state.experiences.findIndex((e) => e.id === params.id);
      if (index < 0) return problem(404, 'not_found');
      if (versionOf(request) !== state.experiences[index]!.version)
        return conflictBody(state.experiences[index]);
      state.experiences.splice(index, 1);
      return new HttpResponse(null, { status: 204 });
    }),

    http.get(`${BASE}/skills`, ({ request }) => {
      const pageNumber = Number(new URL(request.url).searchParams.get('page') ?? '1');
      state.calls.push(`list-skills ${pageNumber}`);
      return HttpResponse.json({
        items: state.skills.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE),
        page: pageNumber,
        pageSize: PAGE_SIZE,
        total: state.skills.length,
      });
    }),
    http.post(`${BASE}/skills`, async ({ request }) => {
      await record('create-skill', request);
      const body = state.bodies.at(-1) as S['SkillRequest'];
      if ((body.name?.en?.length ?? 0) > 80) {
        return invalidBody([{ field: 'name', code: 'too_long', lang: 'en' }]);
      }
      const created = skill(state.skills.length + 1, {
        name: body.name ?? loc(null, null),
        group: body.group ?? loc(null, null),
      });
      state.skills.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
    http.put(`${BASE}/skills/:id`, async ({ params, request }) => {
      await record(`update-skill ${String(params.id)}`, request);
      const found = state.skills.find((s) => s.id === params.id);
      if (!found) return problem(404, 'not_found');
      if (versionOf(request) !== found.version) return conflictBody(found);
      const body = state.bodies.at(-1) as S['SkillRequest'];
      Object.assign(found, { name: body.name, group: body.group, version: found.version + 1 });
      return HttpResponse.json(found);
    }),
    http.delete(`${BASE}/skills/:id`, async ({ params, request }) => {
      await record(`delete-skill ${String(params.id)}`, request, false);
      const index = state.skills.findIndex((s) => s.id === params.id);
      if (index < 0) return problem(404, 'not_found');
      if (versionOf(request) !== state.skills[index]!.version)
        return conflictBody(state.skills[index]);
      state.skills.splice(index, 1);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return state;
}

/** A preview endpoint that answers with the text as one paragraph, and an error for each `:::bad` line. */
export function fakePreview(calls: string[] = []) {
  server.use(
    http.post(`${BASE}/content/preview`, async ({ request }) => {
      const { markdown } = (await request.json()) as { markdown: string };
      calls.push(markdown);
      const errors = markdown
        .split('\n')
        .flatMap((line, index) =>
          line.startsWith(':::bad')
            ? [{ code: 'component_not_allowed', line: index + 1, column: 1, component: 'bad' }]
            : [],
        );
      return HttpResponse.json({ html: `<p>${markdown.replace(/</g, '&lt;')}</p>`, errors });
    }),
  );
  return calls;
}
