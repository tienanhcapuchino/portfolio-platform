import type { BrandingSettings, MediaRef, PublicBranding } from '@portfolio/api-client';
import { HttpResponse, http } from 'msw';
import type { FakeImage } from '../media/fakeMedia';
import { PUBLIC_BRANDING_URL, problem, server } from '../support/server';

export const BRANDING_URL = '*/api/admin/branding';

export interface IssueBody {
  field: string;
  code: string;
  detail?: string;
}

/** The record before the first save: version 0 and every default (BR21.5). */
export function settings(extra: Partial<BrandingSettings> = {}): BrandingSettings {
  return {
    siteName: null,
    copyrightText: null,
    logoDisplayMode: 'besideName',
    publicTheme: 'workshop',
    adminTheme: 'workshop',
    sharedLogo: { light: null, dark: null },
    publicLogo: { light: null, dark: null },
    adminLogo: { light: null, dark: null },
    favicon: null,
    version: 0,
    updatedAt: null,
    ...extra,
  };
}

export const refOf = (image: FakeImage): MediaRef => ({
  mediaId: image.id,
  path: image.publicPath,
  width: image.width,
  height: image.height,
});

const asImage = (ref: MediaRef | null | undefined) =>
  ref?.path ? { path: ref.path, width: ref.width ?? 1, height: ref.height ?? 1, alt: null } : null;

/** What the public read says for these settings (BR21.4: the name falls back to the profile's). */
export function publicOf(stored: BrandingSettings, profileName = 'Tien Anh'): PublicBranding {
  const site = (own: BrandingSettings['adminLogo'], theme: string) => {
    const set = own.light ? own : stored.sharedLogo;
    const light = asImage(set.light);
    return { theme, logo: light ? { light, dark: asImage(set.dark) } : null };
  };
  return {
    siteName: stored.siteName?.trim() || profileName,
    copyrightText: stored.copyrightText,
    logoDisplayMode: stored.logoDisplayMode,
    favicon: asImage(stored.favicon),
    public: site(stored.publicLogo, stored.publicTheme),
    admin: site(stored.adminLogo, stored.adminTheme),
  };
}

interface RefBody {
  mediaId: string;
}
interface SetBody {
  light: RefBody | null;
  dark: RefBody | null;
}
interface SaveBody {
  siteName: string | null;
  copyrightText: string | null;
  logoDisplayMode: string;
  publicTheme: string;
  adminTheme: string;
  sharedLogo: SetBody;
  publicLogo: SetBody;
  adminLogo: SetBody;
  favicon: RefBody | null;
  closingTitle?: { vi: string | null; en: string | null } | null;
  closingText?: { vi: string | null; en: string | null } | null;
}

/**
 * The branding API of the tests, in memory: one record under a version, a save that wants the version in `If-Match`,
 * and the public read drawn from the same record. `calls` names every request in order. A test can make the next save
 * a 422 (`invalid`), make the stored record change behind the screen (`otherTab`) and make reads fail (`getFails`).
 */
export function fakeBranding(items: FakeImage[], initial: BrandingSettings = settings()) {
  const state = {
    stored: initial,
    calls: [] as string[],
    bodies: [] as SaveBody[],
    matches: [] as (string | null)[],
    publicReads: 0,
    publicRequests: [] as Request[],
    getFails: 0,
    invalid: null as IssueBody[] | null,
    /** The conflict answer carries no `current`, so the screen has to read it again. */
    conflictWithoutCurrent: false,
  };
  const ref = (body: RefBody | null): MediaRef | null => {
    const found = body ? items.find((item) => item.id === body.mediaId) : undefined;
    return found ? refOf(found) : null;
  };
  const set = (body: SetBody) => ({ light: ref(body.light), dark: ref(body.dark) });

  server.use(
    http.get(BRANDING_URL, () => {
      state.calls.push('get');
      if (state.getFails > 0) {
        state.getFails -= 1;
        return problem(500, 'boom');
      }
      return HttpResponse.json(state.stored);
    }),
    http.put(BRANDING_URL, async ({ request }) => {
      const body = (await request.json()) as SaveBody;
      state.calls.push('put');
      state.bodies.push(body);
      state.matches.push(request.headers.get('if-match'));
      if (state.invalid) {
        return HttpResponse.json(
          {
            type: 'urn:portfolio:error:validation_failed',
            title: 'validation_failed',
            status: 422,
            code: 'validation_failed',
            traceId: 'abc',
            errors: state.invalid,
          },
          { status: 422, headers: { 'content-type': 'application/problem+json' } },
        );
      }
      if (Number(request.headers.get('if-match')) !== state.stored.version) {
        return HttpResponse.json(
          {
            type: 'urn:portfolio:error:version_conflict',
            title: 'version_conflict',
            status: 409,
            code: 'version_conflict',
            traceId: 'abc',
            ...(state.conflictWithoutCurrent ? {} : { current: state.stored }),
          },
          { status: 409, headers: { 'content-type': 'application/problem+json' } },
        );
      }
      state.stored = {
        ...state.stored,
        siteName: body.siteName,
        copyrightText: body.copyrightText,
        logoDisplayMode: body.logoDisplayMode,
        publicTheme: body.publicTheme,
        adminTheme: body.adminTheme,
        sharedLogo: set(body.sharedLogo),
        publicLogo: set(body.publicLogo),
        adminLogo: set(body.adminLogo),
        favicon: ref(body.favicon),
        closingTitle: body.closingTitle ?? state.stored.closingTitle,
        closingText: body.closingText ?? state.stored.closingText,
        version: state.stored.version + 1,
        updatedAt: '2026-12-16T09:00:00Z',
      };
      return HttpResponse.json(state.stored);
    }),
    http.get(PUBLIC_BRANDING_URL, ({ request }) => {
      state.publicReads += 1;
      state.publicRequests.push(request);
      return HttpResponse.json(publicOf(state.stored));
    }),
  );
  return state;
}
