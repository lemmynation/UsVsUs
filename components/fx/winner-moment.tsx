"use client";

import { useEffect, useState } from "react";
import { Celebration } from "@/components/game/reveal-moments";
import { useFxLevel } from "@/hooks/use-fx-level";
import { Fx3D } from "./fx-3d";

const SHOW_MS = 5200;

/**
 * End of the game: a 3D gold trophy spins in with a burst of stars (capable phones), or a
 * trophy drop plus confetti (lighter phones). It floats over the top of the screen, never
 * moves the results, ignores taps and clears itself after a few seconds.
 */
export function WinnerMoment() {
  const level = useFxLevel();
  const [showing, setShowing] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShowing(false), SHOW_MS);
    return () => clearTimeout(timer);
  }, []);

  if (level === "off" || !showing) return null;
  return (
    <div aria-hidden className="fx-fade-out pointer-events-none fixed inset-x-0 top-0 z-30 flex h-72 justify-center">
      {level === "full" ? (
        <Fx3D kind="trophy" className="h-full w-full max-w-md" />
      ) : (
        <>
          <span className="trophy-drop mt-10 text-8xl drop-shadow-[0_6px_0_var(--us-ink)]">🏆</span>
          <Celebration />
        </>
      )}
    </div>
  );
}
