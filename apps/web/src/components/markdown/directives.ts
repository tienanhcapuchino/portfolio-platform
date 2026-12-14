import allowlist from '../../../../../contracts/markdown/allowlist.json';

/** The shape of the nodes this plugin reads or writes; the full tree types belong to unified. */
interface MdNode {
  type: string;
  name?: string;
  value?: string;
  url?: string;
  alt?: string;
  attributes?: Record<string, string | null | undefined> | null;
  children?: MdNode[];
  data?: { hName?: string; hProperties?: Record<string, string>; directiveLabel?: boolean };
}

type ComponentRules = Record<string, { tag: string }>;

const COMPONENTS = allowlist.components as ComponentRules;
const IMAGE_PATH = new RegExp(allowlist.imagePathPattern);

/** The tags the three components draw, so the element filter of the Markdown lets them through. */
export const COMPONENT_TAGS: string[] = [
  ...new Set(Object.values(COMPONENTS).map((component) => component.tag)),
  'figcaption',
];

/** The elements of the shared list that the site draws. */
export const LISTED_ELEMENTS: string[] = allowlist.elements;

function paragraphOf(text: string): MdNode {
  return { type: 'paragraph', children: [{ type: 'text', value: text }] };
}

function figure(node: MdNode): MdNode[] {
  const src = node.attributes?.src ?? '';
  if (!IMAGE_PATH.test(src)) {
    return [];
  }
  const caption = (node.children ?? []).filter((child) => !child.data?.directiveLabel);
  const inline =
    caption.length === 1 && caption[0]?.type === 'paragraph'
      ? (caption[0].children ?? [])
      : caption;
  const children: MdNode[] = [{ type: 'image', url: src, alt: node.attributes?.alt ?? '' }];
  if (inline.length > 0) {
    children.push({ type: 'figcaption', data: { hName: 'figcaption' }, children: inline });
  }
  return [
    {
      type: 'figure',
      data: { hName: 'figure', hProperties: { 'data-component': 'figure' } },
      children,
    },
  ];
}

function transform(node: MdNode): MdNode[] {
  switch (node.type) {
    case 'textDirective':
      // ":word" in a sentence is only text; it is not one of the components.
      return [{ type: 'text', value: `:${node.name ?? ''}` }];
    case 'leafDirective':
      return [paragraphOf(`::${node.name ?? ''}`)];
    case 'containerDirective': {
      const name = node.name ?? '';
      const rule = Object.hasOwn(COMPONENTS, name) ? COMPONENTS[name] : undefined;
      if (!rule) {
        return [];
      }
      if (name === 'figure') {
        return figure(node);
      }
      return [
        {
          type: 'component',
          data: { hName: rule.tag, hProperties: { 'data-component': name } },
          children: (node.children ?? []).filter((child) => !child.data?.directiveLabel),
        },
      ];
    }
    default:
      return [node];
  }
}

function walk(node: MdNode): void {
  if (!node.children) {
    return;
  }
  for (const child of node.children) {
    walk(child);
  }
  node.children = node.children.flatMap(transform);
}

/**
 * remark plugin: turns the three fenced components of the shared list (note, warning, figure) into elements and every other
 * directive back into plain text, so a stray colon never drops words. A component outside the list is left out; the Content API
 * refuses such text when it is saved (BR4.4, BR4.5).
 */
export function remarkComponents() {
  return (tree: MdNode) => {
    walk(tree);
  };
}
