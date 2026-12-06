import QRCode from 'qrcode';
import { describe, expect, it } from 'vitest';
import {
  attemptSize,
  decodeLuminance,
  planAttempts,
  rgbaToLuminance,
  searchQr,
  type Attempt,
  type Luminance,
  type QrSource,
} from './qr-search';

const UPN =
  'UPNQR\n\n\n\n\n\n\n\n00000000500\n\n\nGDSV\nRacun 42\n\nSI56020170014356205\n' +
  'RF18539007547034\nIme Prejemnika\nUlica 2\n2000 Maribor\n115\n';
const DECOY = 'https://example.com/pay-with-some-other-app';

const isUpn = (text: string) => text.startsWith('UPNQR\n');

/** A white page of the given size. */
function page(width: number, height: number): Luminance {
  return { data: new Uint8ClampedArray(width * height).fill(255), width, height };
}

/**
 * Draw a QR for `text` with its top-left corner at (x, y), `module` px per
 * module, clearing the 4-module quiet zone around it as a printed bill does.
 */
function drawQr(target: Luminance, text: string, x: number, y: number, module: number): void {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const quiet = 4 * module;
  const span = modules.size * module + 2 * quiet;
  for (let dy = 0; dy < span; dy += 1) {
    const row = (y - quiet + dy) * target.width;
    target.data.fill(255, row + x - quiet, row + x - quiet + span);
  }
  for (let r = 0; r < modules.size; r += 1) {
    for (let c = 0; c < modules.size; c += 1) {
      if (!modules.get(r, c)) continue;
      for (let dy = 0; dy < module; dy += 1) {
        const row = (y + r * module + dy) * target.width;
        target.data.fill(0, row + x + c * module, row + x + (c + 1) * module);
      }
    }
  }
}

/** Fake printed text: deterministic rows of dark dashes across the page. */
function drawText(target: Luminance): void {
  let seed = 7;
  const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let y = 40; y < target.height - 40; y += 28) {
    for (let x = 40; x < target.width - 40; x += 4 + Math.floor(random() * 40)) {
      const w = 6 + Math.floor(random() * 30);
      for (let dy = 0; dy < 12; dy += 1) {
        const row = (y + dy) * target.width;
        target.data.fill(40, row + x, row + Math.min(x + w, target.width - 40));
      }
    }
  }
}

/** Box-filter crop + downscale, what a canvas drawImage does in the browser. */
function sourceFrom(image: Luminance): QrSource & { rendered: Attempt[] } {
  const rendered: Attempt[] = [];
  return {
    width: image.width,
    height: image.height,
    rendered,
    render(attempt) {
      rendered.push(attempt);
      const { region } = attempt;
      const out = attemptSize(attempt);
      const data = new Uint8ClampedArray(out.width * out.height);
      const sx = region.width / out.width;
      const sy = region.height / out.height;
      for (let oy = 0; oy < out.height; oy += 1) {
        const y0 = Math.floor(region.y + oy * sy);
        const y1 = Math.max(y0 + 1, Math.floor(region.y + (oy + 1) * sy));
        for (let ox = 0; ox < out.width; ox += 1) {
          const x0 = Math.floor(region.x + ox * sx);
          const x1 = Math.max(x0 + 1, Math.floor(region.x + (ox + 1) * sx));
          let sum = 0;
          let count = 0;
          for (let y = y0; y < Math.min(y1, image.height); y += 1) {
            for (let x = x0; x < Math.min(x1, image.width); x += 1) {
              sum += image.data[y * image.width + x] ?? 255;
              count += 1;
            }
          }
          data[oy * out.width + ox] = count ? sum / count : 255;
        }
      }
      return { data, width: out.width, height: out.height };
    },
  };
}

const fullPlan = (w: number, h: number) => [
  ...planAttempts(w, h, 'quick'),
  ...planAttempts(w, h, 'thorough'),
];

describe('planAttempts', () => {
  it('tries a small image once whole, at its own size', () => {
    expect(planAttempts(800, 600, 'quick')).toEqual([
      { region: { x: 0, y: 0, width: 800, height: 600 }, maxSide: 800 },
    ]);
  });

  it('tries a huge image whole at several smaller sizes, largest first', () => {
    const sides = planAttempts(4000, 3000, 'quick').map((attempt) => attempt.maxSide);
    expect(sides).toEqual([2400, 1600, 1000]);
  });

  it('covers every pixel with overlapping tiles and never renders one larger than 2000 px', () => {
    const [width, height] = [4961, 7016]; // A4 at 600 dpi
    const tiles = planAttempts(width, height, 'thorough');
    expect(tiles).toHaveLength(9 + 25);
    for (const tile of tiles) {
      expect(tile.region.x + tile.region.width).toBeLessThanOrEqual(width + 1);
      expect(tile.region.y + tile.region.height).toBeLessThanOrEqual(height + 1);
      const size = attemptSize(tile);
      expect(Math.max(size.width, size.height)).toBeLessThanOrEqual(2000);
    }
    const right = Math.max(...tiles.map((t) => t.region.x + t.region.width));
    const bottom = Math.max(...tiles.map((t) => t.region.y + t.region.height));
    expect(right).toBeGreaterThanOrEqual(width - 1);
    expect(bottom).toBeGreaterThanOrEqual(height - 1);
  });

  it('skips tiling an image too small to cut up', () => {
    expect(planAttempts(300, 300, 'thorough')).toEqual([]);
  });
});

describe('decodeLuminance', () => {
  it('reads a clean QR', () => {
    const image = page(400, 400);
    drawQr(image, UPN, 40, 40, 4);
    expect(decodeLuminance(image)).toBe(UPN);
  });

  it('returns null for a blank image', () => {
    expect(decodeLuminance(page(200, 200))).toBeNull();
  });
});

describe('rgbaToLuminance', () => {
  it('maps black, white and pure green to their luma', () => {
    const rgba = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 0, 255, 0, 255]);
    expect(Array.from(rgbaToLuminance(rgba, 3, 1).data)).toEqual([0, 255, 150]);
  });
});

describe('searchQr', () => {
  it('finds a small QR on a cluttered A4 page scanned at 300 dpi', async () => {
    const image = page(2480, 3508);
    drawText(image);
    drawQr(image, UPN, 160, 2900, 4); // bottom-left, where the UPN form puts it
    const hit = await searchQr(sourceFrom(image), fullPlan(2480, 3508), isUpn);
    expect(hit).toEqual({ text: UPN, wanted: true });
  });

  it('finds a QR too small to survive downscaling the whole page, via the tiles', async () => {
    const image = page(4961, 7016); // A4 at 600 dpi
    drawQr(image, UPN, 3800, 5900, 2);
    const source = sourceFrom(image);

    // Premise: none of the whole-page attempts can see it…
    const quick = await searchQr(source, planAttempts(4961, 7016, 'quick'), isUpn);
    expect(quick).toBeNull();

    // …but a tile at full resolution can.
    const hit = await searchQr(source, planAttempts(4961, 7016, 'thorough'), isUpn);
    expect(hit).toEqual({ text: UPN, wanted: true });
  });

  it('keeps searching past a QR that is not wanted', async () => {
    const image = page(2000, 2000);
    drawQr(image, DECOY, 100, 100, 8);
    drawQr(image, UPN, 1300, 1400, 4);
    const hit = await searchQr(sourceFrom(image), fullPlan(2000, 2000), isUpn);
    expect(hit).toEqual({ text: UPN, wanted: true });
  });

  it('falls back to the unwanted QR when nothing wanted is found', async () => {
    const image = page(1200, 1200);
    drawQr(image, DECOY, 100, 100, 8);
    const hit = await searchQr(sourceFrom(image), fullPlan(1200, 1200), isUpn);
    expect(hit).toEqual({ text: DECOY, wanted: false });
  });

  it('returns null when there is no QR at all', async () => {
    const image = page(1200, 1600);
    drawText(image);
    expect(await searchQr(sourceFrom(image), fullPlan(1200, 1600), isUpn)).toBeNull();
  });

  it('stops at the first wanted hit', async () => {
    const image = page(1000, 1000);
    drawQr(image, UPN, 100, 100, 6);
    const source = sourceFrom(image);
    await searchQr(source, fullPlan(1000, 1000), isUpn);
    expect(source.rendered).toHaveLength(1);
  });
});
