/** The parts of a case study, read from the Markdown of the project: one part per `##` heading. */
export type CaseKind = 'problem' | 'how' | 'decisions' | 'did' | 'results' | 'other';

export interface CaseSection {
  readonly id: string;
  readonly kind: CaseKind;
  readonly title: string;
  /** The Markdown under the heading. */
  readonly markdown: string;
}

const KNOWN: Readonly<Record<string, CaseKind>> = {
  problem: 'problem',
  'bài toán': 'problem',
  'how i work': 'how',
  'cách tôi làm việc': 'how',
  'key decisions': 'decisions',
  'quyết định chính': 'decisions',
  'what i did': 'did',
  'phần tôi làm': 'did',
  results: 'results',
  'kết quả': 'results',
};

function slugOf(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug === '' ? 'section' : slug;
}

/** Cuts the text at its `##` headings; text before the first heading is dropped. A text without any is one "summary" part. */
export function caseSections(source: string | null, summaryTitle: string): CaseSection[] {
  if (source === null || source.trim() === '') {
    return [];
  }
  const parts: CaseSection[] = [];
  let current: { title: string; lines: string[] } | null = null;
  const used = new Set<string>();
  const close = () => {
    if (current === null) {
      return;
    }
    const kind = KNOWN[current.title.trim().toLowerCase()] ?? 'other';
    let id = kind === 'other' ? slugOf(current.title) : kind;
    while (used.has(id)) {
      id += '-2';
    }
    used.add(id);
    parts.push({
      id,
      kind,
      title: current.title.trim(),
      markdown: current.lines.join('\n').trim(),
    });
  };
  let sawHeading = false;
  for (const line of source.split(/\r?\n/)) {
    const heading = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading && !line.startsWith('###')) {
      close();
      sawHeading = true;
      current = { title: heading[1]!, lines: [] };
    } else if (current !== null) {
      current.lines.push(line);
    }
  }
  close();
  if (!sawHeading) {
    return [{ id: 'summary', kind: 'other', title: summaryTitle, markdown: source.trim() }];
  }
  return parts;
}

/** The `###` blocks of a part: a title and the text under it. */
export function subsections(markdown: string): { title: string; text: string }[] {
  const blocks: { title: string; text: string }[] = [];
  let current: { title: string; lines: string[] } | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^###\s+(.+?)\s*$/.exec(line);
    if (heading) {
      if (current) {
        blocks.push({ title: current.title, text: current.lines.join('\n').trim() });
      }
      current = { title: heading[1]!, lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) {
    blocks.push({ title: current.title, text: current.lines.join('\n').trim() });
  }
  return blocks;
}

/** The items of a Markdown list (`- item`); null when the text is anything but a list. */
export function listItems(markdown: string): string[] | null {
  const items: string[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    if (line.trim() === '') {
      continue;
    }
    const item = /^[-*]\s+(.+)$/.exec(line);
    if (!item) {
      return null;
    }
    items.push(item[1]!);
  }
  return items.length > 0 ? items : null;
}

/** The paragraphs of a text (blank-line separated); null when it holds a heading, list or code fence. */
export function paragraphs(markdown: string): string[] | null {
  const blocks = markdown
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block !== '');
  if (blocks.some((block) => /^(#|[-*]\s|\d+\.\s|```|>|\|)/.test(block))) {
    return null;
  }
  return blocks.map((block) => block.replace(/\s*\n\s*/g, ' '));
}
