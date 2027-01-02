import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Language } from '@/features/content/contentApi';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import type { CvLayout } from './cvApi';
import { useCvApi } from './useCvApi';

export const PREVIEW_DEBOUNCE_MS = 700;
const BUSY_RETRY_MS = 1500;
const ZOOMS = [1, 1.35] as const;
/** Drawn larger than it is shown, so the text stays sharp at 135% and on a dense screen. */
const RENDER_SCALE = 2;

type Outcome = 'drawn' | 'invalid' | 'limited' | 'unavailable' | 'failed';
type State = Outcome | 'drawing' | 'broken';

interface Props {
  config: RuntimeConfig;
  language: Language;
  layout: CvLayout;
  /** False while the layout has a value the server would refuse. */
  valid: boolean;
}

/**
 * The real PDF of what is on the screen, drawn by PDF.js (U12). Changes are gathered for a moment, one request runs at a
 * time and a busy server is asked again. A PDF.js that does not work leaves the download of the page.
 */
export function PreviewPane({ config, language, layout, valid }: Props) {
  const { t } = useI18n();
  const api = useCvApi(config);
  // What the last round came to, and for which settings; until it is for these, the preview is being drawn.
  const [answer, setAnswer] = useState<{ key: string; outcome: Outcome } | null>(null);
  const [broken, setBroken] = useState(false);
  const [drawing, setDrawing] = useState<{ key: string; pdf: string } | null>(null);
  const [pages, setPages] = useState(0);
  const [zoom, setZoom] = useState<(typeof ZOOMS)[number]>(1);
  const sheets = useRef<HTMLDivElement>(null);
  const wanted = useRef<CvLayout | null>(null);
  const running = useRef(false);
  const alive = useRef(true);
  const retry = useRef<number | undefined>(undefined);
  const task = useRef<{ destroy: () => Promise<void> } | null>(null);
  const key = JSON.stringify(layout);
  const state: State = broken
    ? 'broken'
    : !valid
      ? 'invalid'
      : answer?.key === key
        ? answer.outcome
        : 'drawing';

  async function send() {
    const next = wanted.current;
    if (running.current || !next || !alive.current) {
      return;
    }
    wanted.current = null;
    running.current = true;
    const result = await api.preview(language, next);
    running.current = false;
    if (!alive.current) {
      return;
    }
    if (wanted.current) {
      // A newer change waits: its answer is the one to show.
      void send();
    } else if (result.kind === 'ok') {
      setDrawing({ key: JSON.stringify(next), pdf: result.data.pdf });
    } else if (result.kind === 'busy') {
      wanted.current = next;
      retry.current = window.setTimeout(() => void send(), BUSY_RETRY_MS);
    } else if (result.kind === 'rate-limited') {
      setAnswer({ key: JSON.stringify(next), outcome: 'limited' });
    } else if (result.kind === 'unavailable' || result.kind === 'invalid') {
      setAnswer({ key: JSON.stringify(next), outcome: result.kind });
    } else {
      setAnswer({ key: JSON.stringify(next), outcome: 'failed' });
    }
  }

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearTimeout(retry.current);
      void task.current?.destroy();
    };
  }, []);

  useEffect(() => {
    window.clearTimeout(retry.current);
    wanted.current = null;
    if (!valid) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      wanted.current = JSON.parse(key) as CvLayout;
      void send();
    }, PREVIEW_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
    // `send` reads only refs and stable values, so the layout is what starts a new round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, valid]);

  useEffect(() => {
    if (!drawing) {
      return undefined;
    }
    let current = true;
    void (async () => {
      try {
        const { openPdf } = await import('./pdfjs-engine');
        const data = Uint8Array.from(atob(drawing.pdf), (character) => character.charCodeAt(0));
        const loading = openPdf(data);
        const document_ = await loading.promise;
        const drawn: HTMLCanvasElement[] = [];
        for (let number = 1; number <= document_.numPages; number += 1) {
          const page = await document_.getPage(number);
          const viewport = page.getViewport({ scale: RENDER_SCALE });
          const canvas = window.document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.className = 'h-auto w-full bg-white shadow-md';
          canvas.dataset.testid = 'cv-page-canvas';
          canvas.setAttribute('role', 'img');
          canvas.setAttribute('aria-label', t('cv.preview.page', { number: String(number) }));
          await page.render({ canvas, viewport }).promise;
          drawn.push(canvas);
        }
        if (!current || !alive.current) {
          void loading.destroy();
          return;
        }
        // The old PDF goes only after the new one is drawn, so the preview does not flash.
        sheets.current?.replaceChildren(...drawn);
        void task.current?.destroy();
        task.current = loading;
        setPages(drawn.length);
        setAnswer({ key: drawing.key, outcome: 'drawn' });
      } catch {
        if (current && alive.current) {
          setBroken(true);
        }
      }
    })();
    return () => {
      current = false;
    };
  }, [drawing, t]);

  const messages: Record<State, string> = {
    drawing: t('cv.preview.drawing'),
    drawn: t('cv.preview.drawn'),
    invalid: t('cv.preview.invalid'),
    limited: t('cv.status.limited'),
    unavailable: t('cv.status.unavailable'),
    failed: t('cv.status.failed'),
    broken: t('cv.preview.broken'),
  };

  return (
    <section
      className="flex min-w-0 flex-col items-center gap-3 rounded-lg border border-border bg-muted p-3"
      aria-label={t('cv.preview.title')}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-sm" data-testid="cv-pages">
          {pages > 0 ? t('cv.preview.pages', { count: String(pages) }) : '—'}
        </span>
        <span role="status" className="text-sm text-muted-foreground">
          {state === 'broken' ? '' : messages[state]}
        </span>
        <div className="flex gap-1" role="group" aria-label={t('cv.preview.zoom')}>
          {ZOOMS.map((value) => (
            <Button
              key={value}
              type="button"
              variant={zoom === value ? 'primary' : 'ghost'}
              className="min-h-11 border border-border text-sm"
              aria-pressed={zoom === value}
              onClick={() => setZoom(value)}
            >
              {value === 1 ? t('cv.preview.fit') : '135%'}
            </Button>
          ))}
        </div>
      </div>
      {state === 'broken' && (
        <p role="alert" className="m-0 text-sm text-danger" data-testid="cv-preview-failed">
          {messages.broken}
        </p>
      )}
      <div className="w-full overflow-x-auto">
        <div
          ref={sheets}
          className="mx-auto flex flex-col gap-4"
          style={{ width: `${zoom * 100}%`, maxWidth: `${zoom * 595}px` }}
        />
      </div>
    </section>
  );
}
