'use client';

import { useState } from 'react';
import { ProtoIcon } from '@/components/ui/ProtoIcon';
import type { Locale } from '@/lib/config';

export type DownloadState = 'idle' | 'loading' | 'rate-limited' | 'error' | 'unavailable';

export interface CvDownloadButtonProps {
  readonly lang: Locale;
  /** Text of the button, and the messages of each state, already in the language of the page. */
  readonly label: string;
  readonly loadingLabel: string;
  readonly rateLimitedText: string;
  readonly errorText: string;
  readonly unavailableText: string;
  readonly retryLabel: string;
  /** The PDF is not there yet (the API says so): a message instead of a button (PS14). */
  readonly unavailable?: boolean;
  readonly variant?: 'primary' | 'secondary' | 'link';
  readonly testId?: string;
}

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

/**
 * The download button of the CV. It is a real link to the API, so it works without scripts; with
 * scripts the file is fetched in place so that a refusal (too many downloads, an error) is shown
 * on the page instead of replacing it (PS14, PS34).
 */
export function CvDownloadButton(props: CvDownloadButtonProps) {
  const { lang, label, variant = 'primary', testId = 'cv-download' } = props;
  const [state, setState] = useState<DownloadState>(props.unavailable ? 'unavailable' : 'idle');

  if (state === 'unavailable') {
    return (
      <p className="cv-message" role="status" data-testid={`${testId}-unavailable`}>
        {props.unavailableText}
      </p>
    );
  }

  const download = async (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    if (state === 'loading') {
      return;
    }
    setState('loading');
    try {
      const response = await fetch(cvUrl(lang, campaignOfVisit()), {
        headers: { Accept: 'application/pdf' },
      });
      if (response.status === 429) {
        setState('rate-limited');
        return;
      }
      if (response.status === 404) {
        setState('unavailable');
        return;
      }
      if (!response.ok) {
        setState('error');
        return;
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
      setState('idle');
    } catch {
      setState('error');
    }
  };

  const message =
    state === 'rate-limited' ? props.rateLimitedText : state === 'error' ? props.errorText : null;

  return (
    <div className="cv-download">
      <a
        className={variant === 'link' ? 'd-link' : variant === 'secondary' ? 'btn' : 'btn primary'}
        href={cvUrl(lang, null)}
        download
        onClick={download}
        aria-busy={state === 'loading'}
        data-testid={testId}
      >
        {state === 'idle' && variant !== 'link' ? <ProtoIcon name="down" /> : null}
        {state === 'loading' ? props.loadingLabel : message ? props.retryLabel : label}
      </a>
      {message ? (
        <p className="cv-message" role="alert" data-testid={`${testId}-message`}>
          {message}
        </p>
      ) : null}
    </div>
  );
}

/** The file name of a `Content-Disposition: attachment; filename="x.pdf"` header, or null. */
export function fileNameOf(header: string | null): string | null {
  const match = header ? /filename="([^"\\/]+)"/.exec(header) : null;
  return match ? match[1] : null;
}
