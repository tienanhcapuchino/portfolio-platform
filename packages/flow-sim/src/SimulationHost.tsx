'use client';

import { useEffect, useRef } from 'react';
import type { FlowLocale, ProtoFlow } from './scenario';
import { stageOptions } from './stage-options';

export interface SimulationHostProps {
  readonly slug: string;
  readonly flow: ProtoFlow;
  readonly locale: FlowLocale;
  /** The first picture and words, as the server drew them. */
  readonly html: string;
}

/**
 * Starts the simulation in the browser. The drawing and timing code is loaded after the page is there, on its own: it is most
 * of the script of a project page, and the first picture does not need it.
 */
export function SimulationHost({ slug, flow, locale, html }: SimulationHostProps) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let left = false;
    let stop: (() => void) | undefined;
    void import('./proto-stage').then(
      ({ configure, initFlow, initLoan }) => {
        const element = host.current;
        if (left || !element) {
          return;
        }
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        // A second start (development mode runs effects twice) begins from clean markup.
        element.innerHTML = html;
        configure(stageOptions({ slug, flow, locale }, reduce));
        stop = flow.renderer === 'cabinet-stepper' ? initLoan() : initFlow();
      },
      // The script did not load: the first picture and the first words stay, as without script.
      () => undefined,
    );
    return () => {
      left = true;
      stop?.();
    };
  }, [html, slug, flow, locale]);
  return (
    <div
      ref={host}
      style={{ display: 'contents' }}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
