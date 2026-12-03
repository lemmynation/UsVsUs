"use client";

import { useSyncExternalStore } from "react";
import { fxPref, subscribeFxPref } from "@/lib/fx-pref";
import { useReducedMotion } from "./use-reduced-motion";

/**
 * How much eye candy this phone gets:
 * - "off": the player asked for less motion (phone setting or our Effects: Off). Nothing moves.
 * - "lite": CSS effects only (Effects: Simple, cheap phones, Data Saver, no WebGL, automated tests).
 * - "full": CSS plus the 3D scenes, which download three.js after the page is up.
 */
export type FxLevel = "off" | "lite" | "full";

let cached: boolean | undefined;

function canDo3d(): boolean {
  if (cached !== undefined) return cached;
  // shortcut: deviceMemory/connection are Chrome-only hints; Safari reports none and gets 3D. Revisit if iPhones lag.
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  cached =
    !nav.webdriver && // tests get the light version: fast and deterministic
    !nav.connection?.saveData &&
    (nav.deviceMemory ?? 8) >= 4 &&
    (nav.hardwareConcurrency ?? 8) >= 4 &&
    typeof WebGL2RenderingContext !== "undefined";
  return cached;
}

const noop = () => () => {};

export function useFxLevel(): FxLevel {
  const reduced = useReducedMotion();
  const capable = useSyncExternalStore(noop, canDo3d, () => false);
  const simple = useSyncExternalStore(subscribeFxPref, () => fxPref() === "simple", () => false);
  if (reduced) return "off";
  return capable && !simple ? "full" : "lite";
}
