import { planAttempts, searchQr, type QrHit } from '../core/qr-search';
import { decodeUpn } from '../core/upn';
import type { TranslationKey } from '../i18n';
import { canvasSource } from './canvas-source';
import { ingestErrorKey, ingestUpn } from './ingest';
import type { SentPayment } from './store';

export type BillFileResult =
  | { ok: true; entry: SentPayment }
  | { ok: false; error: TranslationKey };

/** What the file pickers accept: any image, or a PDF (some phones omit the MIME type). */
export const BILL_FILE_ACCEPT = 'image/*,application/pdf,.pdf';

export function isPdf(file: Pick<File, 'type' | 'name'>): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

/** Images and PDFs are bills worth reading; anything else in a drop or paste is not. */
export function isBillFile(file: Pick<File, 'type' | 'name'>): boolean {
  return file.type.startsWith('image/') || isPdf(file);
}

/** A UPN code, even a broken one — a broken UPN deserves its own error message. */
function isUpnCode(text: string): boolean {
  const decoded = decodeUpn(text);
  return decoded.ok || decoded.reason !== 'not-upn';
}

async function searchImage(file: Blob): Promise<QrHit | null> {
  // from-image applies the EXIF rotation phone cameras write.
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const { width, height } = bitmap;
    const source = canvasSource(bitmap, width, height);
    return await searchQr(
      source,
      [...planAttempts(width, height, 'quick'), ...planAttempts(width, height, 'thorough')],
      isUpnCode,
    );
  } finally {
    bitmap.close();
  }
}

async function searchFile(file: File): Promise<QrHit | null> {
  if (!isPdf(file)) return searchImage(file);
  const { searchPdf } = await import('./pdf');
  return searchPdf(await file.arrayBuffer(), isUpnCode);
}

/**
 * Find the UPN QR in an uploaded photo, screenshot or PDF and convert it.
 * Shared by the desktop upload/paste/drop and the phone's upload button, so
 * both report the same errors for the same file.
 */
export async function readBillFile(file: File): Promise<BillFileResult> {
  let hit: QrHit | null;
  try {
    hit = await searchFile(file);
  } catch {
    // Corrupt or password-protected PDF, an image format the browser can't decode.
    return { ok: false, error: 'error.unreadableFile' };
  }
  if (!hit) return { ok: false, error: 'error.noQrInFile' };

  const result = ingestUpn(hit.text);
  return result.ok ? result : { ok: false, error: ingestErrorKey(result.reason) };
}
