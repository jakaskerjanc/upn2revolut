// Loaded on demand (dynamic import) the first time someone picks a PDF, so
// pdf.js never weighs on the camera or image paths. The legacy build runs on
// the older iOS/Android browsers the phone view has to support.
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { planAttempts, searchQr, type QrHit } from '../core/qr-search';
import { canvasSource } from './canvas-source';

GlobalWorkerOptions.workerSrc = workerUrl;

/** Bills put the UPN QR on page 1; long statements may bury it a little deeper. */
const MAX_PAGES = 20;
/** Long side of a rendered page: A4 at ~270 dpi, enough for a 4 cm QR. */
const RENDER_LONG_SIDE = 3200;

/**
 * Search a PDF's pages for a QR. Two passes: a quick whole-page look at every
 * page first, so a QR on page 9 is not stuck behind eight pages of tiling,
 * then the tiled pass. Each page is rendered, searched and released in turn,
 * so memory stays at one page however long the PDF is.
 */
export async function searchPdf(
  data: ArrayBuffer,
  isWanted: (text: string) => boolean,
): Promise<QrHit | null> {
  const loadingTask = getDocument({ data });
  const canvas = document.createElement('canvas');
  let fallback: QrHit | null = null;
  try {
    const pdf = await loadingTask.promise;
    const pageCount = Math.min(pdf.numPages, MAX_PAGES);
    for (const depth of ['quick', 'thorough'] as const) {
      for (let number = 1; number <= pageCount; number += 1) {
        const page = await pdf.getPage(number);
        try {
          const base = page.getViewport({ scale: 1 });
          const scale = RENDER_LONG_SIDE / Math.max(base.width, base.height);
          const viewport = page.getViewport({ scale });
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          await page.render({ canvas, viewport, background: '#ffffff' }).promise;

          const hit = await searchQr(
            canvasSource(canvas, canvas.width, canvas.height),
            planAttempts(canvas.width, canvas.height, depth),
            isWanted,
          );
          if (hit?.wanted) return hit;
          fallback ??= hit;
        } finally {
          page.cleanup();
        }
      }
    }
    return fallback;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    await loadingTask.destroy();
  }
}
