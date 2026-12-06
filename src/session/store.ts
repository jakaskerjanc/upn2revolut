import { useSyncExternalStore } from 'react';
import type { Payment } from '../core/payment';
import { loadLanguage, saveLanguage, type Lang, type TranslationKey } from '../i18n';
import {
  applyTheme,
  loadThemeChoice,
  resolveTheme,
  saveThemeChoice,
  systemPrefersDark,
  type Theme,
} from './theme';

export interface SentPayment {
  id: string;
  epc: string;
  payment: Payment;
}

export type CameraError = 'denied' | 'not-found' | 'insecure-context' | 'unknown';

/** Whether the scanner's 2× toggle shows, and which way it is set. */
export type CameraZoom = 'unavailable' | 'off' | 'on';

export interface AppState {
  lang: Lang;
  theme: Theme;
  /** Newest first, capped at five. In memory only — never persisted. */
  payments: SentPayment[];
  cameraError: CameraError | null;
  cameraZoom: CameraZoom;
  /**
   * A one-shot message for the view to toast. Held as a translation key rather
   * than text so `session/` never has to reach for a component or a dictionary.
   */
  notice: TranslationKey | null;
}

const MAX_PAYMENTS = 5;

export function initialState(): AppState {
  return {
    lang: 'sl',
    theme: 'light',
    payments: [],
    cameraError: null,
    cameraZoom: 'unavailable',
    notice: null,
  };
}

let state: AppState = {
  ...initialState(),
  lang: loadLanguage(),
  theme: resolveTheme(loadThemeChoice(), systemPrefersDark()),
};
const listeners = new Set<() => void>();

export function getState(): AppState {
  return state;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function set(patch: Partial<AppState>): void {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function setLang(lang: Lang): void {
  saveLanguage(lang);
  set({ lang });
}

/** The user picked a theme: apply it and remember it, overriding the system from now on. */
export function setTheme(theme: Theme): void {
  saveThemeChoice(theme);
  applyTheme(theme);
  set({ theme });
}

/** The system theme changed and the user hasn't picked one: follow it without saving. */
export function followSystemTheme(theme: Theme): void {
  applyTheme(theme);
  set({ theme });
}

export function addPayment(entry: SentPayment): void {
  set({ payments: [entry, ...state.payments].slice(0, MAX_PAYMENTS) });
}

/** Drop the current payment so the step machine returns to `scan`. */
export function resetPayments(): void {
  set({ payments: [] });
}

export function setCameraError(cameraError: CameraError | null): void {
  set({ cameraError });
}

export function setCameraZoom(cameraZoom: CameraZoom): void {
  set({ cameraZoom });
}

export function setNotice(notice: TranslationKey | null): void {
  set({ notice });
}

/** The payment to act on: the newest one, or null when none scanned yet. */
export function currentPayment(current: AppState): SentPayment | null {
  return current.payments[0] ?? null;
}
