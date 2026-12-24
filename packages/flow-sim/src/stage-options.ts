import type { FlowLocale, ProtoFlow } from './scenario';

/** One scenario in the shape the drawing code (`proto-stage.ts`) reads, on the server and in the browser. */
export function stageOptions(
  { slug, flow, locale }: { slug: string; flow: ProtoFlow; locale: FlowLocale },
  reduce: boolean,
) {
  return {
    lang: locale,
    reduce,
    flows: { [slug]: flow },
    // The steps of the loan of the cabinet.
    loan: flow.steps.map((step) => ({
      en: step.en,
      vi: step.vi,
      btn: step.btn ?? ['', ''],
      log: step.log,
    })),
  };
}
