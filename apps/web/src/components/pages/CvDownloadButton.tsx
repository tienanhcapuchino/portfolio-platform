'use client';

import { useState } from 'react';
import { ProtoIcon } from '@/components/ui/ProtoIcon';
import type { Locale } from '@/lib/config';
import { cvUrl, downloadCv } from '@/lib/cv-download';

export { cvUrl, fileNameOf } from '@/lib/cv-download';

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
    const result = await downloadCv(lang);
    setState(result === 'done' ? 'idle' : result);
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
