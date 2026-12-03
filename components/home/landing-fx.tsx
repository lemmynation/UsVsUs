"use client";

import { useEffect, useState } from "react";
import { Fx3D } from "@/components/fx/fx-3d";
import { useFxLevel } from "@/hooks/use-fx-level";

const SEEN_KEY = "uvu:intro-seen";

/** True once per browser session: the first time a landing page opens. */
function useFirstOpen(): boolean {
  const [first, setFirst] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      return; // storage blocked: skip the intro rather than replay it on every page
    }
    // Set after mount on purpose: the server and first paint render without the intro.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFirst(true);
  }, []);
  return first;
}

/**
 * Landing-page wow: on first open a pink and a blue panel clash in the middle with a VS, then
 * split away; on capable phones, 3D shapes then drift behind the page. Taps go straight through
 * (pointer-events: none), the page underneath renders as normal, and nothing plays with reduced motion.
 */
export function LandingFx() {
  const level = useFxLevel();
  const first = useFirstOpen();
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    if (!first) return;
    const timer = setTimeout(() => setIntroDone(true), 1400);
    return () => clearTimeout(timer);
  }, [first]);

  if (level === "off") return null;
  return (
    <>
      <Fx3D kind="ambient" intro={first} className="fixed inset-0 -z-10 h-full w-full opacity-60" />
      {first && !introDone && (
        <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          <div className="intro-panel-left absolute inset-y-0 left-0 w-1/2 bg-(--us-pink)" />
          <div className="intro-panel-right absolute inset-y-0 right-0 w-1/2 bg-(--us-blue)" />
          <span className="intro-vs font-heading absolute top-1/2 left-1/2 grid size-28 place-items-center rounded-full bg-(--us-yellow) text-5xl font-extrabold text-(--us-ink) ring-8 ring-(--us-ink)">
            vs
          </span>
        </div>
      )}
    </>
  );
}
