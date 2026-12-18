import { HttpResponse, http } from 'msw';
import { SESSION_BODY, SESSION_URL, problem, server } from '../support/server';

export const MEDIA_URL = '*/api/admin/media';
export const OPTIONS_URL = '*/api/admin/projects/cover-options';
export const COVER_URL = '*/api/admin/projects/:id/cover';

export interface FakeImage {
  id: string;
  fileName: string;
  publicPath: string;
  contentType: string;
  sizeBytes: number;
  width: number;
  height: number;
  altVi: string;
  altEn: string;
  uploadedAt: string;
  usageCount: number;
  usages: { kind: string; id: string; title: string; deleted: boolean }[];
}

export const idOf = (index: number) => `00000000-0000-7000-8000-${String(index).padStart(12, '0')}`;

export function image(index: number, extra: Partial<FakeImage> = {}): FakeImage {
  return {
    id: idOf(index),
    fileName: `photo-${index}.png`,
    publicPath: `/api/public/media/${idOf(index)}.webp`,
    contentType: 'image/webp',
    sizeBytes: 150_000,
    width: 1200,
    height: 800,
    altVi: '',
    altEn: '',
    uploadedAt: new Date(Date.UTC(2026, 11, 12, 12) - index * 60_000).toISOString(),
    usageCount: 0,
    usages: [],
    ...extra,
  };
}

export function images(count: number): FakeImage[] {
  return Array.from({ length: count }, (_, position) => image(position + 1));
}

export const PROJECT_A = idOf(901);
export const PROJECT_B = idOf(902);
/** The one record of the appearance settings (U11), the id its usage rows carry. */
export const SETTINGS_ID = idOf(990);

/**
 * A signed in API with a media library kept in memory; `calls` names every request in order. Not answered by this
 * function: the upload, which each test describes.
 */
export function fakeMedia(initial: FakeImage[], pageSize = 24) {
  const state = {
    items: initial,
    calls: [] as string[],
    headers: [] as (string | null)[],
    projects: [
      { id: PROJECT_A, title: 'Project A', coverMediaId: null as string | null },
      { id: PROJECT_B, title: 'Project B', coverMediaId: idOf(900) as string | null },
    ],
    /** Images the appearance settings use (U11): the id of the image and its roles, for example "favicon, logo". */
    settings: {} as Record<string, string>,
  };

  const settingsUsage = (mediaId: string) => {
    const roles = state.settings[mediaId];
    return roles ? [{ kind: 'sitesettings', id: SETTINGS_ID, title: roles, deleted: false }] : [];
  };

  server.use(
    http.get(SESSION_URL, () => HttpResponse.json(SESSION_BODY)),
    http.get(MEDIA_URL, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get('page') ?? '1');
      state.calls.push(`list ${page}`);
      return HttpResponse.json({
        items: state.items.slice((page - 1) * pageSize, page * pageSize),
        page,
        pageSize,
        total: state.items.length,
      });
    }),
    http.delete(`${MEDIA_URL}/:id`, ({ params, request }) => {
      state.calls.push(`delete ${String(params.id)}`);
      state.headers.push(request.headers.get('x-portfolio-admin'));
      const found = state.items.find((item) => item.id === params.id);
      if (!found) {
        return problem(404, 'not_found');
      }
      const inSettings = settingsUsage(found.id);
      if (inSettings.length > 0) {
        return HttpResponse.json(
          {
            type: 'urn:portfolio:error:media_in_use',
            title: 'media_in_use',
            status: 409,
            code: 'media_in_use',
            usages: inSettings,
          },
          { status: 409, headers: { 'content-type': 'application/problem+json' } },
        );
      }
      state.items = state.items.filter((item) => item !== found);
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${MEDIA_URL}/:id/usages`, ({ params }) => {
      state.calls.push(`usages ${String(params.id)}`);
      return HttpResponse.json([
        ...state.projects
          .filter((project) => project.coverMediaId === params.id)
          .map((project) => ({
            kind: 'project',
            id: project.id,
            title: project.title,
            deleted: false,
          })),
        ...settingsUsage(String(params.id)),
      ]);
    }),
    http.put(`${MEDIA_URL}/:id/alt`, async ({ params, request }) => {
      const body = (await request.json()) as { altVi: string; altEn: string };
      state.calls.push(`alt ${String(params.id)} ${body.altVi}|${body.altEn}`);
      const found = state.items.find((item) => item.id === params.id);
      if (!found) {
        return problem(404, 'not_found');
      }
      Object.assign(found, body);
      return HttpResponse.json(found);
    }),
    http.get(OPTIONS_URL, () => {
      state.calls.push('options');
      return HttpResponse.json(state.projects);
    }),
    http.put(COVER_URL, async ({ params, request }) => {
      const body = (await request.json()) as { mediaId: string };
      state.calls.push(`set-cover ${String(params.id)} ${body.mediaId}`);
      const project = state.projects.find((item) => item.id === params.id);
      if (!project) {
        return problem(404, 'not_found');
      }
      project.coverMediaId = body.mediaId;
      return HttpResponse.json({ projectId: project.id, coverMediaId: body.mediaId });
    }),
    http.delete(COVER_URL, ({ params }) => {
      state.calls.push(`remove-cover ${String(params.id)}`);
      const project = state.projects.find((item) => item.id === params.id);
      if (project) {
        project.coverMediaId = null;
      }
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return state;
}
