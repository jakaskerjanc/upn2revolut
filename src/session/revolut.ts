/**
 * Opens Revolut straight on its QR scanner. Undocumented, so openRevolut
 * checks whether the app actually launched. The desktop launch QR
 * (src/assets/revolut-qr.png) encodes this too: re-run `pnpm qr:revolut`
 * after changing it.
 */
export const REVOLUT_LINK = 'revolut://app/payments-qr-scan';

/** How long to wait for the page to background before calling the launch failed. */
const LAUNCH_TIMEOUT_MS = 1500;

/**
 * Follow the deep link and report whether the app actually took over.
 *
 * MUST be called synchronously from a real tap: iOS blocks programmatic
 * navigation to custom schemes. An unregistered scheme fails silently on
 * Android and raises a system dialog on iOS, so the only reliable signal is
 * whether the page backgrounded.
 */
export function openRevolut(link: string, onFailure: () => void): void {
  let settled = false;

  const finish = (failed: boolean): void => {
    if (settled) return;
    settled = true;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.clearTimeout(timer);
    if (failed) onFailure();
  };

  function onVisibilityChange(): void {
    if (document.visibilityState === 'hidden') finish(false);
  }

  document.addEventListener('visibilitychange', onVisibilityChange);
  const timer = window.setTimeout(() => finish(true), LAUNCH_TIMEOUT_MS);

  window.location.href = link;
}
