export const DEFAULT_REVOLUT_LINK = 'revolut://app/payments-qr-scan';

/** How long to wait for the page to background before calling the launch failed. */
const LAUNCH_TIMEOUT_MS = 1500;

const ALLOWED_SCHEME = /^(revolut:|https:)/i;

/**
 * The build-time VITE_REVOLUT_DEEPLINK if it is a valid revolut: or https: URL,
 * else the default. Deliberately not overridable from the page URL: the link
 * ends up in a QR code on our page, so a crafted URL must not choose it.
 */
export function resolveRevolutLink(envLink: string | undefined): string {
  const candidate = envLink?.trim();
  if (candidate && ALLOWED_SCHEME.test(candidate)) {
    try {
      new URL(candidate);
      return candidate;
    } catch {
      // Malformed: fall back to the default.
    }
  }
  return DEFAULT_REVOLUT_LINK;
}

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
