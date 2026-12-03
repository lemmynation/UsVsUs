/**
 * The player's choice of how much animation they want, remembered on this phone only:
 * - "full": everything this phone can handle (3D on capable phones).
 * - "simple": light CSS effects only, no 3D.
 * - "off": nothing moves, same as the phone's reduced-motion setting.
 */
export type FxPref = "full" | "simple" | "off";

export const FX_PREFS: readonly FxPref[] = ["full", "simple", "off"];

const STORAGE_KEY = "uvu:fx";
let fallback: FxPref = "full"; // when storage is blocked, until the page closes

export function fxPref(): FxPref {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return FX_PREFS.includes(saved as FxPref) ? (saved as FxPref) : "full";
  } catch {
    return fallback;
  }
}

const listeners = new Set<() => void>();

export function subscribeFxPref(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** Mirrors the choice onto <html data-fx>, which the CSS uses to stop animations when "off". */
export function applyFxPref(pref: FxPref = fxPref()): void {
  document.documentElement.dataset.fx = pref;
}

export function setFxPref(pref: FxPref): void {
  fallback = pref;
  try {
    window.localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // Storage blocked: `fallback` keeps the choice.
  }
  applyFxPref(pref);
  for (const notify of listeners) notify();
}
