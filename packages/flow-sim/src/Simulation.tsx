'use client';

import { useEffect, useRef } from 'react';
import { configure, flowBlock, initFlow, initLoan, loanBlock } from './proto-stage';
import type { FlowLocale, ProtoFlow } from './scenario';

export interface SimulationProps {
  /** The project: the simulation of a case study is told apart by it (the id of the markup of the prototype). */
  readonly slug: string;
  readonly flow: ProtoFlow;
  readonly locale: FlowLocale;
}

/** What the prototype draws for a scenario, as markup; the same string on the server and in the browser. */
function markup({ slug, flow, locale }: SimulationProps): string {
  configure({ lang: locale, reduce: false, flows: { [slug]: flow }, loan: loanSteps(flow) });
  return flow.renderer === 'cabinet-stepper' ? loanBlock() : flowBlock(slug);
}

/** The steps of the loan of the cabinet in the shape the drawing code reads. */
function loanSteps(flow: ProtoFlow) {
  return flow.steps.map((step) => ({
    en: step.en,
    vi: step.vi,
    btn: step.btn ?? ['', ''],
    log: step.log,
  }));
}

/**
 * One simulation: the pictures, the words of the step, the buttons and the message log. The drawing and the timing are the
 * code of the prototype (`proto-stage.ts`); this component only gives it the scenario, and starts it once the page is there.
 * Without script the first picture and the first words stay as the server wrote them.
 */
export function Simulation(props: SimulationProps) {
  const host = useRef<HTMLDivElement>(null);
  const html = markup(props);
  const { slug, flow, locale } = props;
  useEffect(() => {
    const element = host.current;
    if (!element) {
      return;
    }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // A second start (development mode runs effects twice) begins from clean markup.
    element.innerHTML = html;
    configure({ lang: locale, reduce, flows: { [slug]: flow }, loan: loanSteps(flow) });
    if (flow.renderer === 'cabinet-stepper') {
      initLoan();
    } else {
      initFlow();
    }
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
