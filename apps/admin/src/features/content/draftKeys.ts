import { draftKey } from '@/lib/draftStorage';

export type DraftKind = 'project' | 'page' | 'profile' | 'experience' | 'skill';

/** The key of the browser backup of one item (BR11.1): per kind and id, so two items never share a draft. */
export const draftKeyOf = (kind: DraftKind, id: string): string => draftKey(kind, id);
