"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

/**
 * A number that ticks up from `from` to `to` (scores, the Us Score) in under a second.
 * Reduced-motion phones get the final number straight away.
 */
export function CountUp({ to, from = 0, ms = 900 }: { to: number; from?: number; ms?: number }) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(from);

  useEffect(() => {
    if (reduced || from === to) return;
    const started = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const x = Math.min((now - started) / ms, 1);
      setValue(Math.round(from + (to - from) * (1 - Math.pow(1 - x, 3))));
      if (x < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [from, to, ms, reduced]);

  // One plain number (not a hidden copy) so copying or reading the page gives the score once.
  return <>{reduced ? to : value}</>;
}
