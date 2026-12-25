import type { ProjectDto, ProjectRequest } from './contentApi';
import { emptyLocalized, localizedBody, localizedOf } from './limits';

type L = { vi: string; en: string };

/** The limits and closed lists of `ProjectShowcase` of the api. */
export const SHOWCASE_LIMITS = {
  shortName: 40,
  oneLiner: 200,
  board: 30,
  proofValue: 12,
  proofText: 80,
} as const;

export const STATUSES = ['live', 'done'] as const;
export const PICTURES = [
  'portfolio',
  'factory',
  'nvr',
  'qc',
  'cabinet',
  'nhg',
  'curricula',
] as const;
export const CASE_FIGURES = ['mqtt', 'nvr', 'factory'] as const;

/** What the form holds of the showcase of a project: how the home page and the list tell it. An empty string is "none". */
export interface ShowcaseDraft {
  shortName: L;
  oneLiner: L;
  status: string;
  picture: string;
  featuredOrder: string;
  homeCaseOrder: string;
  caseFigure: string;
  board: { title: string; where: string };
  proof: { order: string; value: string; label: L; name: L };
}

export const emptyShowcase = (): ShowcaseDraft => ({
  shortName: emptyLocalized(),
  oneLiner: emptyLocalized(),
  status: 'live',
  picture: '',
  featuredOrder: '',
  homeCaseOrder: '',
  caseFigure: '',
  board: { title: '', where: '' },
  proof: { order: '', value: '', label: emptyLocalized(), name: emptyLocalized() },
});

export function showcaseOf(showcase: ProjectDto['showcase']): ShowcaseDraft {
  if (!showcase) {
    return emptyShowcase();
  }
  return {
    shortName: localizedOf(showcase.shortName),
    oneLiner: localizedOf(showcase.oneLiner),
    status: showcase.status ?? 'live',
    picture: showcase.picture ?? '',
    featuredOrder: String(showcase.featuredOrder ?? ''),
    homeCaseOrder: String(showcase.homeCaseOrder ?? ''),
    caseFigure: showcase.caseFigure ?? '',
    board: { title: showcase.board?.title ?? '', where: showcase.board?.where ?? '' },
    proof: {
      order: String(showcase.proof?.order ?? ''),
      value: showcase.proof?.value ?? '',
      label: localizedOf(showcase.proof?.label),
      name: localizedOf(showcase.proof?.name),
    },
  };
}

const allBlank = (...texts: string[]) => texts.every((text) => text.trim() === '');
const orderOf = (text: string) => (text === '' ? null : Number(text));

/**
 * The api replaces the whole showcase with what it gets and keeps it when it gets none. So every field is sent together, and a
 * project that has no showcase gets none until something here is filled in.
 */
export function showcaseRequest(draft: ShowcaseDraft, stored: boolean): Partial<ProjectRequest> {
  if (!stored && JSON.stringify(draft) === JSON.stringify(emptyShowcase())) {
    return {};
  }
  const { board, proof } = draft;
  const noProof = allBlank(
    proof.order,
    proof.value,
    proof.label.vi,
    proof.label.en,
    proof.name.vi,
    proof.name.en,
  );
  return {
    showcase: {
      shortName: localizedBody(draft.shortName),
      oneLiner: localizedBody(draft.oneLiner),
      status: draft.status,
      picture: draft.picture === '' ? null : draft.picture,
      featuredOrder: orderOf(draft.featuredOrder),
      homeCaseOrder: orderOf(draft.homeCaseOrder),
      caseFigure: draft.caseFigure === '' ? null : draft.caseFigure,
      board: allBlank(board.title, board.where)
        ? null
        : { title: board.title.trim(), where: board.where.trim() },
      // A figure without a place is sent with the place 0, which the api refuses and names.
      proof: noProof
        ? null
        : {
            order: Number(proof.order),
            value: proof.value.trim(),
            label: localizedBody(proof.label),
            name: localizedBody(proof.name),
          },
    },
  };
}
