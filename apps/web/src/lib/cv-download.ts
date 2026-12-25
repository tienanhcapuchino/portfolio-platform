import type { Locale } from '@/lib/config';

/** The address of the download; `utm_campaign` is the one of the visit, when there is one (PS34). */
export function cvUrl(lang: Locale, campaign: string | null): string {
  const query = new URLSearchParams({ lang });
  if (campaign) {
    query.set('utm_campaign', campaign);
  }
  return `/api/public/cv.pdf?${query.toString()}`;
}

function campaignOfVisit(): string | null {
  try {
    const fromAddress = new URLSearchParams(window.location.search).get('utm_campaign');
    return fromAddress || sessionStorage.getItem('utm_campaign');
  } catch {
    return null;
  }
}

export type DownloadResult = 'done' | 'rate-limited' | 'unavailable' | 'error';

/** Fetches the PDF and hands it to the browser as a download; a refusal is an answer, never a thrown error (PS14, PS34). */
export async function downloadCv(lang: Locale): Promise<DownloadResult> {
  try {
    const response = await fetch(cvUrl(lang, campaignOfVisit()), {
      headers: { Accept: 'application/pdf' },
    });
    if (response.status === 429) {
      return 'rate-limited';
    }
    if (response.status === 404) {
      return 'unavailable';
    }
    if (!response.ok) {
      return 'error';
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileNameOf(response.headers.get('Content-Disposition')) ?? `cv-${lang}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return 'done';
  } catch {
    return 'error';
  }
}

/** The file name of a `Content-Disposition: attachment; filename="x.pdf"` header, or null. */
export function fileNameOf(header: string | null): string | null {
  const match = header ? /filename="([^"\\/]+)"/.exec(header) : null;
  return match ? match[1] : null;
}
