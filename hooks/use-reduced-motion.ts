"use client";

import { useSyncExternalStore } from "react";
import { fxPref, subscribeFxPref } from "@/lib/fx-pref";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  const unsubscribe = subscribeFxPref(onChange);
  return () => {
    media.removeEventListener("change", onChange);
    unsubscribe();
  };
}

/**
 * True when the player asked for less motion: on their phone, or with Effects "Off" in our
 * settings. CSS handles animations; this is for JS effects.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches || fxPref() === "off",
    () => true, // server render: assume no motion until the browser says otherwise
  );
}
