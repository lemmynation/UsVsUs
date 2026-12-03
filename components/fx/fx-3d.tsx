"use client";

import { useEffect, useRef } from "react";
import { useFxLevel } from "@/hooks/use-fx-level";
import { cn } from "@/lib/utils";
import type { SceneKind } from "./scene";

/**
 * A 3D scene, only on phones that get full effects. three.js is fetched after the page is up
 * (dynamic import, after a short idle), so it never slows the first paint. Elsewhere: nothing.
 */
export function Fx3D({ kind, intro, className }: { kind: SceneKind; intro?: boolean; className?: string }) {
  const level = useFxLevel();
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (level !== "full") return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    const start = () =>
      import("./scene")
        .then(({ startScene }) => {
          if (!cancelled && canvas.current) stop = startScene(canvas.current, { kind, intro });
        })
        .catch((error) => console.warn("[fx] 3D scene unavailable", error));
    // The trophy is the moment itself; the landing backdrop can wait for the page to settle.
    const timer = setTimeout(start, kind === "trophy" ? 0 : 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      stop?.();
    };
  }, [level, kind, intro]);

  if (level !== "full") return null;
  return <canvas ref={canvas} aria-hidden className={cn("pointer-events-none", className)} />;
}
