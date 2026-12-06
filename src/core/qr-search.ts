import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  QRCodeReader,
  RGBLuminanceSource,
} from '@zxing/library';

/** A rectangle in source-image pixels. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * One decode attempt: crop `region` out of the source and scale it down so its
 * long side is at most `maxSide` (never up). Scaling is the renderer's job — a
 * canvas in the browser, a plain resampler in tests.
 */
export interface Attempt {
  region: Rect;
  maxSide: number;
}

/** 8-bit grayscale pixels, row-major, one byte per pixel. */
export interface Luminance {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** Anything a search can crop and scale: a decoded photo, a rendered PDF page. */
export interface QrSource {
  width: number;
  height: number;
  render(attempt: Attempt): Luminance | Promise<Luminance>;
}

export interface QrHit {
  text: string;
  /** Whether the caller's `isWanted` accepted it (for us: it is a UPN code). */
  wanted: boolean;
}

/** Long-side caps for whole-image attempts, largest first. */
const WHOLE_IMAGE_SIDES = [2400, 1600, 1000];
/** Tile grids: n=2 cuts the image into halves, n=3 into thirds. */
const TILE_GRIDS = [2, 3];
const TILE_MAX_SIDE = 2000;

/** Output size of an attempt: the region scaled down (never up) to fit maxSide. */
export function attemptSize(attempt: Attempt): { width: number; height: number } {
  const { width, height } = attempt.region;
  const scale = Math.min(1, attempt.maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Whole-image attempts at a few sizes. A huge photo decodes best somewhat
 * downscaled (less noise, faster); a smaller size sometimes helps a QR that is
 * large and blurry. Sizes at or above the image's own size collapse into one.
 */
function wholeImageAttempts(width: number, height: number): Attempt[] {
  const longSide = Math.max(width, height);
  const region = { x: 0, y: 0, width, height };
  const sides = WHOLE_IMAGE_SIDES.filter((side) => side < longSide);
  if (sides.length < WHOLE_IMAGE_SIDES.length) sides.unshift(longSide);
  return sides.map((maxSide) => ({ region, maxSide }));
}

/**
 * Overlapping tiles, each 1/n of the image with a half-tile stride, so a QR
 * cut by one tile's edge sits whole inside a neighbour (as long as it is at
 * most half a tile across). Tiles help when the bill is cluttered — other
 * finder-like shapes, text, a second QR — and when the QR is too small to
 * survive downscaling the whole page.
 */
function tileAttempts(width: number, height: number): Attempt[] {
  const attempts: Attempt[] = [];
  for (const n of TILE_GRIDS) {
    const tileW = width / n;
    const tileH = height / n;
    if (Math.max(tileW, tileH) < 200) continue; // too small to be worth it
    for (let row = 0; row < 2 * n - 1; row += 1) {
      for (let col = 0; col < 2 * n - 1; col += 1) {
        attempts.push({
          region: {
            x: Math.round((col * tileW) / 2),
            y: Math.round((row * tileH) / 2),
            width: Math.round(tileW),
            height: Math.round(tileH),
          },
          maxSide: TILE_MAX_SIDE,
        });
      }
    }
  }
  return attempts;
}

/**
 * The attempts to run on an image of this size. 'quick' is whole-image only
 * and finds a QR in a crop, screenshot or clean scan; 'thorough' is the tiles,
 * the slower pass a cluttered page or a tiny QR needs.
 */
export function planAttempts(width: number, height: number, depth: 'quick' | 'thorough'): Attempt[] {
  return depth === 'quick' ? wholeImageAttempts(width, height) : tileAttempts(width, height);
}

const HINTS = new Map<DecodeHintType, unknown>([
  [DecodeHintType.TRY_HARDER, true],
  [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE]],
]);

/** Decode a single QR from grayscale pixels, or null when there is none. */
export function decodeLuminance(luminance: Luminance): string | null {
  try {
    const source = new RGBLuminanceSource(luminance.data, luminance.width, luminance.height);
    const bitmap = new BinaryBitmap(new HybridBinarizer(source));
    return new QRCodeReader().decode(bitmap, HINTS).getText();
  } catch {
    return null; // zxing throws NotFound/Checksum/Format for "nothing here"
  }
}

/** Let the browser paint between attempts so the "reading…" state stays alive. */
function yieldToUi(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Run attempts in order and stop at the first QR `isWanted` accepts. A QR it
 * rejects (a payment-app link, a website) does not stop the search, but is
 * returned when nothing wanted turns up so the caller can say "that QR is not
 * a UPN code" rather than "no QR found".
 */
export async function searchQr(
  source: QrSource,
  attempts: Attempt[],
  isWanted: (text: string) => boolean,
): Promise<QrHit | null> {
  let fallback: QrHit | null = null;
  for (const attempt of attempts) {
    const text = decodeLuminance(await source.render(attempt));
    if (text !== null) {
      if (isWanted(text)) return { text, wanted: true };
      fallback ??= { text, wanted: false };
    }
    await yieldToUi();
  }
  return fallback;
}

/** Convert canvas RGBA pixels to the grayscale zxing reads (Rec. 601 luma). */
export function rgbaToLuminance(rgba: Uint8ClampedArray, width: number, height: number): Luminance {
  const data = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 0; i < data.length; i += 1, p += 4) {
    data[i] = ((rgba[p] ?? 0) * 299 + (rgba[p + 1] ?? 0) * 587 + (rgba[p + 2] ?? 0) * 114) / 1000;
  }
  return { data, width, height };
}
