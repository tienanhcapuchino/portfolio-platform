// PDF.js, in a chunk of its own: the file name gives the chunk its `pdfjs-` name, which the bundle budget counts apart.
// Loaded only when a preview is drawn.
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

/** The loading task of a PDF; `destroy()` of the task frees its worker. */
export const openPdf = (data: Uint8Array) => getDocument({ data });
