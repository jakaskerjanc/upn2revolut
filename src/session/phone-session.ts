import type { TranslationKey } from '../i18n';
import { ingestErrorKey, ingestUpn } from './ingest';
import { startScanner, type ScannerHandle } from './scanner';
import {
  addPayment,
  getState,
  resetPayments,
  setCameraError,
  setCameraZoom,
  setNotice,
} from './store';
import {
  applyZoom,
  loadZoomPreference,
  saveZoomPreference,
  trackZoomPlan,
  type ZoomPlan,
} from './zoom';

let scanner: ScannerHandle | null = null;
let scannerVideo: HTMLVideoElement | null = null;
/** The live camera track and its 1×/2× values, while the camera can zoom. */
let zoom: { track: MediaStreamTrack; plan: ZoomPlan } | null = null;
let detachTimer: number | null = null;
let lastNoticeAt = 0;

/** A bad read repeats many times a second; only surface it occasionally. */
const NOTICE_COOLDOWN_MS = 3000;

function notice(key: TranslationKey): void {
  const now = Date.now();
  if (now - lastNoticeAt < NOTICE_COOLDOWN_MS) return;
  lastNoticeAt = now;
  setNotice(key);
}

function handleDecode(text: string): void {
  // Already scanned this bill; ignore whatever is still in frame.
  if (getState().payments.length > 0) return;

  const result = ingestUpn(text);
  if (!result.ok) {
    // 'not-upn' is the normal state of a viewfinder — stay silent and keep scanning.
    if (result.reason !== 'not-upn') notice(ingestErrorKey(result.reason));
    return;
  }

  addPayment(result.entry);
  stopScanner();
}

function stopScanner(): void {
  scanner?.stop();
  scanner = null;
  scannerVideo = null;
  zoom = null;
  setCameraZoom('unavailable');
}

async function setZoom(on: boolean): Promise<void> {
  if (!zoom) return;
  const { track, plan } = zoom;
  try {
    await applyZoom(track, on ? plan.zoomed : plan.base);
    // The camera may have been stopped (bill scanned) while this was pending.
    if (zoom?.track === track) setCameraZoom(on ? 'on' : 'off');
  } catch {
    // The browser listed zoom but refused it: hide the toggle rather than lie.
    if (zoom?.track === track) {
      zoom = null;
      setCameraZoom('unavailable');
    }
  }
}

/** Once the camera is live, offer 2× if it can do it, starting at the saved choice. */
function handleStarted(track: MediaStreamTrack): void {
  const plan = trackZoomPlan(track);
  if (!plan) return;
  zoom = { track, plan };
  void setZoom(loadZoomPreference());
}

/**
 * Attach or detach the camera from a video element.
 *
 * StrictMode detaches and immediately reattaches the same node, so a detach
 * defers one task and is cancelled if the node comes straight back — otherwise
 * every mount would restart getUserMedia and flash the viewfinder.
 */
export function attachScanner(video: HTMLVideoElement | null): void {
  if (!video) {
    detachTimer = window.setTimeout(() => {
      detachTimer = null;
      stopScanner();
    }, 0);
    return;
  }

  if (detachTimer !== null) {
    window.clearTimeout(detachTimer);
    detachTimer = null;
  }

  if (scanner && scannerVideo === video) return;

  stopScanner();
  scannerVideo = video;
  setCameraError(null);
  scanner = startScanner(video, handleDecode, setCameraError, handleStarted);
}

/** Flip between 1× and 2× and remember the choice for the next visit. */
export function toggleZoom(): void {
  const on = getState().cameraZoom !== 'on';
  saveZoomPreference(on);
  void setZoom(on);
}

/** Return to the camera for the next bill. */
export function scanAnother(): void {
  resetPayments();
}
