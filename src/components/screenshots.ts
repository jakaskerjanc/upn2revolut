/**
 * Onboarding screenshots, picked up by file name from `src/assets/screenshots/`.
 *
 * A step whose screenshot is missing falls back to its icon, so images can be
 * added (or swapped) without touching code. Expected base names:
 *
 *   scan-phone      — phone camera pointed at a bill's UPN QR
 *   upload-desktop  — desktop upload / paste / drop screen
 *   result          — the generated EPC QR with the Save button
 *   import-revolut  — the saved image picked in Revolut's scanner
 *
 * Use sample or redacted bills only: no real IBANs, references or names.
 */
export type ScreenshotName = 'scan-phone' | 'upload-desktop' | 'result' | 'import-revolut';

const files = import.meta.glob<string>('../assets/screenshots/*.{png,jpg,jpeg,webp,gif,avif}', {
  eager: true,
  import: 'default',
  query: '?url',
});

const byName = new Map<string, string>();
for (const [path, url] of Object.entries(files)) {
  const base = path.split('/').pop()!.replace(/\.[^.]+$/, '');
  byName.set(base, url);
}

export function screenshotUrl(name: ScreenshotName): string | undefined {
  return byName.get(name);
}
