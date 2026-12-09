#!/usr/bin/env node
// Writes src/assets/revolut-qr.png: the QR on the desktop pay screen that
// opens Revolut's scanner, with an R in the middle so it can't be mistaken
// for the EPC code next to it. The link never changes at runtime, so the
// code is generated once and committed; re-run (`pnpm qr:revolut`) only if
// REVOLUT_LINK changes.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import QRCodeStyling from 'qr-code-styling';
import sharp from 'sharp';
import { REVOLUT_LINK as LINK } from '../src/session/revolut.ts';

// "R" from Aeonik Pro Medium (the site's display face) as an outline, so the
// SVG doesn't depend on a font being available wherever it is shown.
const R_PATH =
  'M340 700Q450 700 517.0 639.5Q584 579 584 477Q584 407 547.0 354.0Q510 301 448 279L596 0H468L333 254H179V0H64V700Z' +
  'M179 354H331Q393 354 429.5 387.5Q466 421 466.0 477.0Q466 533 429.5 566.5Q393 600 331 600H179Z';
const logo =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="64 0 532 700" width="532" height="700">` +
  `<path transform="matrix(1 0 0 -1 0 700)" fill="#000000" d="${R_PATH}"/></svg>`;

const qr = new QRCodeStyling({
  jsdom: JSDOM,
  type: 'svg',
  width: 600,
  height: 600,
  margin: 0,
  data: LINK,
  image: `data:image/svg+xml;base64,${Buffer.from(logo).toString('base64')}`,
  qrOptions: { errorCorrectionLevel: 'H' },
  dotsOptions: { type: 'rounded', color: '#000000' },
  cornersSquareOptions: { type: 'extra-rounded', color: '#000000' },
  cornersDotOptions: { type: 'dot', color: '#000000' },
  backgroundOptions: { color: '#ffffff' },
  imageOptions: { hideBackgroundDots: true, imageSize: 0.3, margin: 12, saveAsBlob: true },
});

// Shipped as a PNG, not the SVG: browsers anti-alias the seams between the
// SVG's separately drawn dots into a visible grid at small sizes.
const svg = await qr.getRawData('svg');
const png = await sharp(Buffer.from(svg)).resize(480, 480).png({ palette: true }).toBuffer();
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'revolut-qr.png');
writeFileSync(out, png);
console.log(`Wrote ${path.relative(process.cwd(), out)} (${png.length} bytes) for ${LINK}`);
