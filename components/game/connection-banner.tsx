"use client";

import { useEffect, useState } from "react";
import { T } from "@/components/i18n/language";

const BACK_MS = 3000;

/**
 * Shown while the phone can't reach the server; the room catches up on its own when it's back,
 * and says so for a moment, so players know they didn't miss anything.
 */
export function ConnectionBanner({ reconnecting }: { reconnecting: boolean }) {
  const [was, setWas] = useState(reconnecting);
  const [back, setBack] = useState(false);
  if (was !== reconnecting) {
    setWas(reconnecting);
    setBack(!reconnecting);
  }
  useEffect(() => {
    if (!back) return;
    const timer = setTimeout(() => setBack(false), BACK_MS);
    return () => clearTimeout(timer);
  }, [back]);

  return (
    <div role="status" aria-live="polite" className="sticky top-0 z-10 -mx-5 -mt-8 empty:hidden">
      {reconnecting && (
        <p className="bg-destructive/90 px-5 py-2 text-center text-base font-semibold text-white">
          <T text="Reconnecting… your answers are safe." />
        </p>
      )}
      {back && (
        <p className="bg-emerald-600/90 px-5 py-2 text-center text-base font-semibold text-white">
          <T text="✅ You're back in — all caught up." />
        </p>
      )}
    </div>
  );
}
