/**
 * Camera zoom for the scanner. Browsers expose zoom as a track constraint
 * (Chrome on Android, Safari 17+); TypeScript's DOM lib does not type it yet.
 * Asking for a zoom the phone has a lens for (2× on most multi-camera phones)
 * makes the OS switch to that lens; otherwise it crops the main sensor, which
 * still lets you hold the phone back far enough to focus on a small QR.
 */

export interface ZoomRange {
  min: number;
  max: number;
}

/** The track's zoom value for "1×" and for "2×". */
export interface ZoomPlan {
  base: number;
  zoomed: number;
}

/**
 * Work out 1× and 2× from the track's zoom range and its starting zoom.
 *
 * "2×" is twice the zoom the camera started at, not the absolute value 2:
 * iPhones with an ultra-wide expose it as zoom 1 and open at 2 (the "1×"
 * you see in the Camera app), and Chrome's PTZ ranges run 100–400. Returns
 * null when the camera can't reach 2× — then there is no button.
 */
export function planZoom(range: ZoomRange | undefined, current: number | undefined): ZoomPlan | null {
  if (!range || !Number.isFinite(range.min) || !Number.isFinite(range.max)) return null;
  if (range.max <= range.min || range.min <= 0) return null;
  const base = Math.min(Math.max(current ?? range.min, range.min), range.max);
  const zoomed = base * 2;
  return zoomed <= range.max + 1e-6 ? { base, zoomed } : null;
}

/** Read a video track's zoom plan, or null when the browser exposes no zoom. */
export function trackZoomPlan(track: MediaStreamTrack): ZoomPlan | null {
  if (typeof track.getCapabilities !== 'function') return null; // Firefox
  const capabilities = track.getCapabilities() as MediaTrackCapabilities & { zoom?: ZoomRange };
  const settings = track.getSettings() as MediaTrackSettings & { zoom?: number };
  return planZoom(capabilities.zoom, settings.zoom);
}

export function applyZoom(track: MediaStreamTrack, zoom: number): Promise<void> {
  return track.applyConstraints({ advanced: [{ zoom } as MediaTrackConstraintSet] });
}

/**
 * Chromium only exposes zoom when getUserMedia asks for it (`zoom: true`).
 * WebKit reads that `true` as zoom 1, which on an iPhone with an ultra-wide
 * would open on the ultra-wide, so only Chromium (the one engine with
 * `navigator.userAgentData`) gets asked.
 */
export function zoomRequestConstraint(): Record<string, boolean> {
  return typeof navigator !== 'undefined' && 'userAgentData' in navigator ? { zoom: true } : {};
}

const STORAGE_KEY = 'upn2revolut.zoom';

/** 2× unless the user switched it off: it focuses on a small QR far more easily. */
export function loadZoomPreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveZoomPreference(on: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // Remembering the choice is a convenience, not a requirement.
  }
}
