import { useMemo } from 'react';
import { useI18n } from '@/i18n/I18nProvider';

const MEDIA_SRC = /src="\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"/gi;

const STYLE = `
  :root { color-scheme: light dark; }
  body { margin: 12px; font: 16px/1.6 system-ui, sans-serif; overflow-wrap: anywhere; }
  img { max-width: 100%; height: auto; }
  pre { overflow: auto; padding: 8px; background: rgba(128,128,128,.15); }
  code { font-family: ui-monospace, monospace; }
  table { border-collapse: collapse; }
  th, td { border: 1px solid rgba(128,128,128,.6); padding: 4px 8px; }
  blockquote { margin-left: 0; padding-left: 12px; border-left: 4px solid rgba(128,128,128,.6); }
  aside { margin: 12px 0; padding: 8px 12px; border-left: 4px solid #2563eb; background: rgba(37,99,235,.1); }
  aside[data-component="warning"] { border-color: #c2410c; background: rgba(194,65,12,.1); }
  figure { margin: 12px 0; }
`;

/**
 * The document of the preview: the sanitised HTML of the API, with the library images (`/media/{id}`) pointed at the API
 * that serves them, because a frame without an origin cannot resolve a relative path.
 */
export function previewDocument(html: string, imageBase: string): string {
  const body = html.replace(
    MEDIA_SRC,
    (_, id: string) => `src="${imageBase}/api/public/media/${id}.webp"`,
  );
  return `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>${STYLE}</style></head><body>${body}</body></html>`;
}

/**
 * The HTML the API made, shown in a frame with `sandbox` and no `allow-same-origin` and no `allow-scripts` (NFR6): even
 * if the text of the API had a script, it could not run, read the session or call the API. The frame is named for a
 * screen reader.
 */
export function PreviewFrame({ html, imageBase }: { html: string; imageBase: string }) {
  const { t } = useI18n();
  const document = useMemo(() => previewDocument(html, imageBase), [html, imageBase]);
  return (
    <iframe
      title={t('content.preview.title')}
      sandbox=""
      srcDoc={document}
      className="h-96 w-full rounded-md border border-border bg-background"
      data-testid="preview-frame"
    />
  );
}
