import type { ProjectDto, ProjectRequest } from './contentApi';
import { flowDraftOf, flowRequest } from './flowDraft';
import type { FlowDraft } from './flowDraft';
import { emptyLocalized, localizedBody, localizedOf } from './limits';
import { emptyShowcase, showcaseOf, showcaseRequest } from './projectShowcase';
import type { ShowcaseDraft } from './projectShowcase';

type L = { vi: string; en: string };

export const FACT_LIMITS = {
  metricLabel: 80,
  metricValue: 40,
  tag: 40,
  systemPart: 20_000,
} as const;

export interface MetricRow {
  label: L;
  value: string;
}

export const SYSTEM_PARTS = ['scale', 'architecture', 'tradeOffs', 'measuredResults'] as const;
export type SystemPart = (typeof SYSTEM_PARTS)[number];

/** What the form holds of the facts of a case study: the link, the figures, the topics and the running-system block. */
export interface Facts {
  featured: boolean;
  repositoryUrl: string;
  demoUrl: string;
  /** The topics as the owner types them, separated by commas. */
  tags: string;
  metrics: MetricRow[];
  system: Record<SystemPart, L>;
  /** The story of the case in the list and on the home page, and where it was done (U15). */
  caseTitle: L;
  caseLead: L;
  place: L;
  /** A month as `2026-03`, or empty. */
  periodStart: string;
  periodEnd: string;
  /** The flow simulation, or null for a project without one. */
  flow: FlowDraft | null;
  /** A stored scenario this build cannot draft (a renderer it does not know): a save leaves it as it is. */
  flowKept: boolean;
  /** How the home page and the list show the project, and whether the api has one stored. */
  showcase: ShowcaseDraft;
  showcaseStored: boolean;
}

export const emptyFacts = (): Facts => ({
  featured: false,
  repositoryUrl: '',
  demoUrl: '',
  tags: '',
  metrics: [],
  system: {
    scale: emptyLocalized(),
    architecture: emptyLocalized(),
    tradeOffs: emptyLocalized(),
    measuredResults: emptyLocalized(),
  },
  caseTitle: emptyLocalized(),
  caseLead: emptyLocalized(),
  place: emptyLocalized(),
  periodStart: '',
  periodEnd: '',
  flow: null,
  flowKept: false,
  showcase: emptyShowcase(),
  showcaseStored: false,
});

export function factsOf(project: ProjectDto | null): Facts {
  if (!project) {
    return emptyFacts();
  }
  return {
    featured: project.featured,
    repositoryUrl: project.repositoryUrl ?? '',
    demoUrl: project.demoUrl ?? '',
    tags: project.tags.join(', '),
    metrics: project.metrics.map((metric) => ({
      label: localizedOf(metric.label),
      value: metric.value ?? '',
    })),
    system: {
      scale: localizedOf(project.productionSystem.scale),
      architecture: localizedOf(project.productionSystem.architecture),
      tradeOffs: localizedOf(project.productionSystem.tradeOffs),
      measuredResults: localizedOf(project.productionSystem.measuredResults),
    },
    caseTitle: localizedOf(project.caseTitle),
    caseLead: localizedOf(project.caseLead),
    place: localizedOf(project.place),
    periodStart: (project.period?.start ?? '').slice(0, 7),
    periodEnd: (project.period?.end ?? '').slice(0, 7),
    flow: flowDraftOf(project.flowScenario),
    flowKept: Boolean(project.flowScenario) && flowDraftOf(project.flowScenario) === null,
    showcase: showcaseOf(project.showcase),
    showcaseStored: Boolean(project.showcase),
  };
}

/** The topics of a comma separated text: trimmed, without empty ones. */
export const tagsOf = (text: string): string[] =>
  text
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag !== '');

const blankRow = (row: MetricRow) =>
  row.value.trim() === '' && row.label.vi.trim() === '' && row.label.en.trim() === '';

/** The facts of a save. All of them are sent, so what the form shows is what is stored (an empty link clears it). */
export function factsRequest(facts: Facts): Partial<ProjectRequest> {
  return {
    featured: facts.featured,
    repositoryUrl: facts.repositoryUrl.trim(),
    demoUrl: facts.demoUrl.trim(),
    tags: tagsOf(facts.tags),
    metrics: facts.metrics
      .filter((row) => !blankRow(row))
      .map((row, index) => ({
        label: localizedBody(row.label),
        value: row.value.trim(),
        displayOrder: index,
      })),
    productionSystem: {
      scale: localizedBody(facts.system.scale),
      architecture: localizedBody(facts.system.architecture),
      tradeOffs: localizedBody(facts.system.tradeOffs),
      measuredResults: localizedBody(facts.system.measuredResults),
    },
    caseTitle: localizedBody(facts.caseTitle),
    caseLead: localizedBody(facts.caseLead),
    place: localizedBody(facts.place),
    // Two empty months clear the period.
    period: {
      start: facts.periodStart.trim() === '' ? null : facts.periodStart.trim(),
      end: facts.periodEnd.trim() === '' ? null : facts.periodEnd.trim(),
    },
    ...(facts.flow
      ? { flowScenario: flowRequest(facts.flow) }
      : facts.flowKept
        ? {}
        : { clearFlowScenario: true }),
    ...showcaseRequest(facts.showcase, facts.showcaseStored),
  };
}
