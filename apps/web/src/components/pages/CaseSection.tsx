import { Inline } from '@/components/markdown/Inline';
import { MarkdownContent } from '@/components/markdown/MarkdownContent';
import { listItems, paragraphs, subsections, type CaseSection } from '@/lib/content/case-body';
import type { Locale } from '@/lib/config';
import { translator } from '@/lib/i18n';

/** `~~33 stages~~ **1 work file**`: the before and the now of a part of "how I work". */
function beforeNow(text: string): { before: string; now: string } | null {
  const match = /^~~(.+?)~~\s*\*\*(.+?)\*\*$/.exec(text.trim());
  return match ? { before: match[1]!, now: match[2]! } : null;
}

function How({ markdown, locale }: { readonly markdown: string; readonly locale: Locale }) {
  const t = translator(locale);
  return (
    <div className="w-how">
      {subsections(markdown).map((block, index) => {
        const [first = '', ...rest] = block.text.split(/\n\s*\n/);
        const figures = beforeNow(first);
        return (
          <article key={`${index}-${block.title}`}>
            {figures ? (
              <p className="w-ba">
                <s>
                  <span className="vh">{t('project.before')}</span> {figures.before}
                </s>
                <b>
                  <span className="vh">{t('project.now')}</span> {figures.now}
                </b>
              </p>
            ) : null}
            <h3>{block.title}</h3>
            {(figures ? rest : [first, ...rest])
              .filter((paragraph) => paragraph.trim() !== '')
              .map((paragraph, line) => (
                <p key={`${line}-${paragraph}`}>
                  <Inline text={paragraph.replace(/\s*\n\s*/g, ' ')} />
                </p>
              ))}
          </article>
        );
      })}
    </div>
  );
}

/** One part of the case study as the prototype draws it: the heading and, by kind, paragraphs, decisions or lists. */
export function CaseBody({
  section,
  locale,
}: {
  readonly section: CaseSection;
  readonly locale: Locale;
}) {
  const { kind, markdown } = section;
  if (kind === 'problem') {
    const lines = paragraphs(markdown);
    if (lines) {
      return (
        <>
          {lines.map((line, index) => (
            <p key={`${index}-${line}`}>
              <Inline text={line} />
            </p>
          ))}
        </>
      );
    }
  }
  if (kind === 'decisions') {
    const blocks = subsections(markdown);
    if (blocks.length > 0) {
      return (
        <ul className="dc">
          {blocks.map((block, index) => (
            <li key={`${index}-${block.title}`}>
              <b>{block.title}</b>
              <span>
                <Inline text={block.text.replace(/\s*\n\s*/g, ' ')} />
              </span>
            </li>
          ))}
        </ul>
      );
    }
  }
  if (kind === 'did' || kind === 'results') {
    const items = listItems(markdown);
    if (items) {
      return (
        <ul className={kind === 'results' ? 'plain res' : 'plain'}>
          {items.map((item, index) => (
            <li key={`${index}-${item}`}>
              <Inline text={item} />
            </li>
          ))}
        </ul>
      );
    }
  }
  if (kind === 'how' && subsections(markdown).length > 0) {
    return <How markdown={markdown} locale={locale} />;
  }
  return <MarkdownContent source={markdown} headingOffset={3} />;
}
