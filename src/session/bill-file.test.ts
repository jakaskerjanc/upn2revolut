import { describe, expect, it } from 'vitest';
import { isBillFile, isPdf } from './bill-file';

describe('isPdf', () => {
  it('recognises a PDF by MIME type or, when a phone omits it, by extension', () => {
    expect(isPdf({ type: 'application/pdf', name: 'racun' })).toBe(true);
    expect(isPdf({ type: '', name: 'Racun-2026-11.PDF' })).toBe(true);
    expect(isPdf({ type: 'image/png', name: 'qr.png' })).toBe(false);
  });
});

describe('isBillFile', () => {
  it('accepts images and PDFs, nothing else', () => {
    expect(isBillFile({ type: 'image/jpeg', name: 'IMG_0001.jpg' })).toBe(true);
    expect(isBillFile({ type: 'image/heic', name: 'IMG_0002.heic' })).toBe(true);
    expect(isBillFile({ type: 'application/pdf', name: 'bill.pdf' })).toBe(true);
    expect(isBillFile({ type: 'text/plain', name: 'notes.txt' })).toBe(false);
  });
});
