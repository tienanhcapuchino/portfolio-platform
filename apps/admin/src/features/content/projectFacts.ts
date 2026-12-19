import type { ProjectDto, ProjectRequest } from './contentApi';
import { emptyLocalized, localizedBody, localizedOf } from './limits';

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
  };
}
