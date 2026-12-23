import { expect, type APIRequestContext } from '@playwright/test';
import { adminUrl } from './admin-account';

// u11-site-branding: calls of the admin API that the branding specs use to set up and to clean up. They go through the
// request context of a signed in browser context (the session cookie is in it); a change needs the CSRF signal and the
// admin Origin, as in the app. Nothing here is a secret.
const headers = { 'X-Portfolio-Admin': '1', Origin: adminUrl };

type ImageId = { mediaId: string } | null;
interface LogoBody {
  light: ImageId;
  dark: ImageId;
}

/** The body of `PUT /api/admin/branding`: the whole record. */
export interface BrandingBody {
  siteName: string | null;
  copyrightText: string | null;
  logoDisplayMode: 'besideName' | 'replacesName';
  publicTheme: string;
  adminTheme: string;
  sharedLogo: LogoBody;
  publicLogo: LogoBody;
  adminLogo: LogoBody;
  favicon: ImageId;
}

/** Every default (BR21.5): the settings after a save of this body look the same as before the first save. */
export const defaultBranding: BrandingBody = {
  siteName: null,
  copyrightText: null,
  logoDisplayMode: 'besideName',
  publicTheme: 'workshop',
  adminTheme: 'workshop',
  sharedLogo: { light: null, dark: null },
  publicLogo: { light: null, dark: null },
  adminLogo: { light: null, dark: null },
  favicon: null,
};

export interface UploadedImage {
  id: string;
  fileName: string;
  publicPath: string;
  width: number;
  height: number;
}

/** The shape of `GET /api/public/branding` that the specs read. */
export interface PublicBrandingBody {
  siteName: string;
  copyrightText: string | null;
  logoDisplayMode: string;
  favicon: { path: string; width: number; height: number; alt: string | null } | null;
  public: { theme: string; logo: PublicLogo | null };
  admin: { theme: string; logo: PublicLogo | null };
}
interface PublicLogo {
  light: { path: string; width: number; height: number; alt: string | null };
  dark: { path: string; width: number; height: number; alt: string | null } | null;
}

export const mediaId = (image: UploadedImage): { mediaId: string } => ({ mediaId: image.id });

export async function uploadImage(
  request: APIRequestContext,
  name: string,
  buffer: Buffer,
): Promise<UploadedImage> {
  const response = await request.post(`${adminUrl}/api/admin/media`, {
    headers,
    multipart: { file: { name, mimeType: 'image/png', buffer } },
  });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()) as UploadedImage;
}

/** Saves the whole record: reads the version first, so it works whatever an earlier run left. */
export async function saveBranding(request: APIRequestContext, body: BrandingBody): Promise<void> {
  const current = await request.get(`${adminUrl}/api/admin/branding`, { headers });
  expect(current.status(), await current.text()).toBe(200);
  const { version } = (await current.json()) as { version: number };
  const response = await request.put(`${adminUrl}/api/admin/branding`, {
    headers: { ...headers, 'If-Match': String(version) },
    data: body,
  });
  expect(response.ok(), await response.text()).toBe(true);
}

/** The settings of every spec end here, so the shared data is as the next spec expects it. */
export async function restoreDefaultBranding(request: APIRequestContext): Promise<void> {
  await saveBranding(request, defaultBranding);
}

/** Deletes the images a spec made (their file names start with the prefix). Call it after the settings are restored. */
export async function deleteImagesByPrefix(
  request: APIRequestContext,
  prefix: string,
): Promise<void> {
  const list = await request.get(`${adminUrl}/api/admin/media?page=1`, { headers });
  expect(list.status(), await list.text()).toBe(200);
  const { items } = (await list.json()) as { items: { id: string; fileName: string }[] };
  for (const item of items.filter((candidate) => candidate.fileName.startsWith(prefix))) {
    const response = await request.delete(`${adminUrl}/api/admin/media/${item.id}`, { headers });
    expect(response.ok(), await response.text()).toBe(true);
  }
}
