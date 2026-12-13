import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import type { MediaItem } from '@/features/media/mediaApi';
import { useWideScreen } from '@/features/shell/useWideScreen';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { cn } from '@/lib/cn';
import type { ContentApi, FieldIssue, Language } from './contentApi';
import { issueText } from './issueText';
import { LIMITS, mediaPathOf } from './limits';
import { MediaPickerDialog, imageBaseOf } from './MediaPickerDialog';
import { PreviewFrame } from './PreviewFrame';

/** How long the editor waits after a key press before it asks for a preview (BR4.5). */
export const PREVIEW_DEBOUNCE_MS = 500;

type Component = 'note' | 'warning' | 'figure';
const COMPONENTS: readonly Component[] = ['note', 'warning', 'figure'];

type Preview =
  | { status: 'ok'; text: string; html: string; errors: FieldIssue[] }
  | { status: 'paused' | 'too-large' | 'failed'; text: string };

/** The 0-based place in `text` of a 1-based line and column. */
export function offsetOf(text: string, line: number, column: number): number {
  const lines = text.split('\n');
  let offset = 0;
  for (let index = 0; index < Math.min(line - 1, lines.length); index += 1) {
    offset += lines[index]!.length + 1;
  }
  return Math.min(text.length, offset + Math.max(0, column - 1));
}

/**
 * The Markdown field (BR4): the text with its counter, buttons that put an image of the library or one of the three
 * components at the cursor, and the preview the API makes after a pause, beside the text from 1024 px and in a second
 * tab below. A problem of the text is listed with its line and column and a button that moves the cursor there.
 */
export function MarkdownEditor({
  config,
  api,
  lang,
  label,
  value,
  onChange,
  saveIssues,
  testId,
}: {
  config: RuntimeConfig;
  api: ContentApi;
  lang: Language;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The errors of this text from a refused save (422). */
  saveIssues: readonly FieldIssue[];
  testId: string;
}) {
  const { t } = useI18n();
  const wide = useWideScreen();
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const imageButton = useRef<HTMLButtonElement>(null);
  const componentButton = useRef<HTMLButtonElement>(null);
  const cursor = useRef<number | null>(null);
  const counter = useRef(0);
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [picker, setPicker] = useState<'image' | 'figure' | null>(null);
  const [menu, setMenu] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const imageBase = useMemo(() => imageBaseOf(config), [config]);
  const blank = value.trim() === '';

  useEffect(() => {
    if (value.trim() === '') {
      counter.current += 1;
      return undefined;
    }
    const sequence = (counter.current += 1);
    const timer = window.setTimeout(() => {
      void api.preview(value).then((result) => {
        if (sequence !== counter.current) {
          return;
        }
        if (result.kind === 'ok') {
          setPreview({
            status: 'ok',
            text: value,
            html: result.data.html,
            errors: result.data.errors.map((error) => ({
              field: 'body',
              code: error.code,
              lang,
              line: Number(error.line),
              column: Number(error.column),
              component: error.component,
            })),
          });
        } else if (result.kind === 'rate-limited') {
          setPreview({ status: 'paused', text: value });
        } else if (result.kind === 'too-large') {
          setPreview({ status: 'too-large', text: value });
        } else {
          setPreview({ status: 'failed', text: value });
        }
      });
    }, PREVIEW_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [value, api, lang]);

  // Put the cursor where an insertion ended (after the state of the parent caught up).
  useEffect(() => {
    if (cursor.current !== null && area.current) {
      area.current.focus();
      area.current.setSelectionRange(cursor.current, cursor.current);
      cursor.current = null;
    }
  }, [value]);

  function insert(text: string) {
    const element = area.current;
    // A field the owner has not clicked into takes the insertion at its end, not at an unplaced cursor.
    const placed = element !== null && document.activeElement === element;
    const start = placed ? element.selectionStart : value.length;
    const end = placed ? element.selectionEnd : value.length;
    const before = value.slice(0, start);
    const lead = before === '' || before.endsWith('\n') ? '' : '\n';
    const added = `${lead}${text}`;
    cursor.current = start + added.length;
    onChange(`${before}${added}${value.slice(end)}`);
  }

  function pickImage(item: MediaItem, as: 'image' | 'figure') {
    const alt = (lang === 'vi' ? item.altVi : item.altEn) || item.altEn || item.altVi || '';
    const safe = alt
      .replace(/[[\]"]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    setPicker(null);
    if (as === 'image') {
      insert(`![${safe}](${mediaPathOf(item.id)})\n`);
    } else {
      insert(`:::figure{src="${mediaPathOf(item.id)}" alt="${safe}"}\nCaption\n:::\n`);
    }
  }

  /** Closing the picker without a pick gives the focus back to the button that opened it (a dialog, BR13). */
  function closePicker() {
    const opener = picker === 'figure' ? componentButton : imageButton;
    setPicker(null);
    // The page behind the dialog is inert until the dialog is gone, so the focus moves after it has been removed.
    window.setTimeout(() => opener.current?.focus(), 0);
  }

  function addComponent(component: Component) {
    setMenu(false);
    if (component === 'figure') {
      setPicker('figure');
    } else {
      insert(`:::${component}\nText\n:::\n`);
    }
  }

  const live =
    !blank && preview !== null && preview.text === value && preview.status === 'ok'
      ? preview
      : null;
  const issues: readonly FieldIssue[] = live
    ? live.errors.length > 0
      ? live.errors
      : []
    : saveIssues;
  const showPreview = wide || mode === 'preview';
  const showWrite = wide || mode === 'write';
  const stale = !blank && (preview === null || preview.text !== value);
  const over = value.length > LIMITS.body;

  function goTo(issue: FieldIssue) {
    if (issue.line === null || issue.column === null) {
      return;
    }
    setMode('write');
    const place = offsetOf(value, issue.line, issue.column);
    window.setTimeout(() => {
      area.current?.focus();
      area.current?.setSelectionRange(place, place);
    }, 0);
  }

  return (
    <div className="flex flex-col gap-2" data-testid={testId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={`${id}-text`}>{label}</Label>
        <div
          className="relative flex flex-wrap gap-2"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && menu) {
              event.stopPropagation();
              setMenu(false);
            }
          }}
        >
          <Button
            ref={imageButton}
            variant="ghost"
            className="min-h-11"
            data-testid={`${testId}-insert-image`}
            onClick={() => setPicker('image')}
          >
            {t('content.editor.insertImage')}
          </Button>
          <Button
            ref={componentButton}
            variant="ghost"
            className="min-h-11"
            aria-haspopup="menu"
            aria-expanded={menu}
            data-testid={`${testId}-insert-component`}
            onClick={() => setMenu((open) => !open)}
          >
            {t('content.editor.insertComponent')}
          </Button>
          {menu && (
            <ul
              role="menu"
              className="absolute right-0 top-full z-10 m-0 mt-1 w-44 list-none rounded-md border border-border bg-card p-1 shadow-md"
              data-testid={`${testId}-components`}
            >
              {COMPONENTS.map((component) => (
                <li key={component} role="none">
                  <button
                    type="button"
                    role="menuitem"
                    className="flex min-h-11 w-full items-center rounded px-3 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                    data-testid={`${testId}-component-${component}`}
                    onClick={() => addComponent(component)}
                  >
                    {t(`content.component.${component}`)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {!wide && (
        <div className="flex gap-1" role="group" aria-label={t('content.editor.view')}>
          {(['write', 'preview'] as const).map((which) => (
            <Button
              key={which}
              variant="ghost"
              className={cn('min-h-11', mode === which && 'bg-muted font-semibold')}
              aria-pressed={mode === which}
              data-testid={`${testId}-mode-${which}`}
              onClick={() => setMode(which)}
            >
              {t(which === 'write' ? 'content.editor.write' : 'content.editor.preview')}
            </Button>
          ))}
        </div>
      )}

      <div className={cn('grid gap-3', wide && 'grid-cols-2')}>
        {showWrite && (
          <div className="flex flex-col gap-1">
            <textarea
              ref={area}
              id={`${id}-text`}
              value={value}
              rows={16}
              spellCheck
              aria-invalid={issues.length > 0 || over}
              aria-describedby={`${id}-count ${id}-issues`}
              className="min-h-64 w-full rounded-md border border-input bg-background p-3 font-mono text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-[invalid=true]:border-danger"
              data-testid={`${testId}-text`}
              onChange={(event) => onChange(event.target.value)}
            />
            <p
              id={`${id}-count`}
              className={cn('text-xs', over ? 'text-danger' : 'text-muted-foreground')}
              data-testid={`${testId}-count`}
            >
              {t('content.editor.count', {
                count: value.length.toLocaleString('en-US'),
                max: LIMITS.body.toLocaleString('en-US'),
              })}
            </p>
          </div>
        )}
        {showPreview && (
          <div className="flex flex-col gap-1" data-testid={`${testId}-preview`}>
            <h3 className="text-sm font-medium">{t('content.editor.preview')}</h3>
            {blank && (
              <p className="text-sm text-muted-foreground" data-testid={`${testId}-preview-empty`}>
                {t('content.preview.empty')}
              </p>
            )}
            {!blank && preview?.status === 'ok' && (
              <PreviewFrame html={preview.html} imageBase={imageBase} />
            )}
            {!blank && stale && preview?.status !== 'ok' && (
              <p
                role="status"
                className="text-sm text-muted-foreground"
                data-testid={`${testId}-preview-loading`}
              >
                {t('content.preview.loading')}
              </p>
            )}
            {!blank && preview !== null && preview.status !== 'ok' && preview.text === value && (
              <p
                role="alert"
                className="text-sm text-danger"
                data-testid={`${testId}-preview-problem`}
              >
                {preview.status === 'paused'
                  ? t('content.preview.paused')
                  : preview.status === 'too-large'
                    ? t('content.preview.tooLarge')
                    : t('content.preview.failed')}
              </p>
            )}
          </div>
        )}
      </div>

      <div id={`${id}-issues`} role="status" aria-live="polite" data-testid={`${testId}-issues`}>
        {issues.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm text-danger">
            {issues.map((issue, index) => (
              <li
                key={`${issue.code}-${issue.line}-${issue.column}-${index}`}
                data-testid={`${testId}-issue`}
              >
                {issueText(t, issue)}
                {issue.line !== null && (
                  <Button
                    variant="ghost"
                    className="ml-2 min-h-11"
                    data-testid={`${testId}-issue-go`}
                    onClick={() => goTo(issue)}
                  >
                    {t('content.editor.goTo')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {picker && (
        <MediaPickerDialog
          config={config}
          onPick={(item) => pickImage(item, picker)}
          onClose={closePicker}
        />
      )}
    </div>
  );
}
