"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { preference, preferenceChange, chooseMeasurement, clearMeasurement } from "@/lib/analytics/preferences";
import { visit, stopMeasurement, reportPath } from "@/lib/analytics/measurement";
import { SpeedInsights, WebAnalytics } from "./speed-insights";

function subscribe(update: () => void) {
  const events = [preferenceChange, "storage", "focus", "pageshow"];
  for (const name of events) window.addEventListener(name, update);
  return () => {
    for (const name of events) window.removeEventListener(name, update);
  };
}

export function MeasurementControls({ speed, vercel }: { speed: boolean; vercel: boolean }) {
  const path = usePathname();
  const query = useSearchParams();
  const routeKey =
    path === "/create"
      ? [
          path,
          query.get("game") === "chaos" ? "chaos" : "quiz",
          ["couple", "friends", "circle"].find((mode) => mode === query.get("mode")) ?? "picker",
        ].join(":")
      : path;
  const choice = useSyncExternalStore(subscribe, preference, () => "loading" as const);
  useEffect(() => {
    if (choice === "allow") visit(routeKey);
    if (choice === "decline" || choice === "blocked" || choice === "unset") {
      stopMeasurement();
      clearMeasurement();
    }
  }, [choice, routeKey]);
  if (choice === "loading" || !reportPath(path)) return null;
  const privacy = path === "/privacy";
  return (
    <>
      {speed && choice === "allow" && <SpeedInsights />}
      {vercel && choice === "allow" && <WebAnalytics />}
      {(choice === "unset" || privacy) && (
        <aside
          aria-label="Optional analytics"
          className="bg-card text-foreground mx-auto my-3 w-full max-w-xl rounded-xl p-4 text-sm"
        >
          {choice === "blocked" ? (
            <p>Your browser privacy signal keeps optional analytics off.</p>
          ) : (
            <>
              <p>
                Allow optional analytics, including Google Analytics, to measure which campaigns bring players and which
                games they finish?{" "}
                {!privacy && (
                  <Link href="/privacy" className="underline">
                    Privacy details and settings
                  </Link>
                )}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  size="lg"
                  variant="outline"
                  aria-pressed={choice === "allow"}
                  onClick={() => chooseMeasurement("allow")}
                >
                  Allow analytics
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  aria-pressed={choice === "decline"}
                  onClick={() => chooseMeasurement("decline")}
                >
                  Decline analytics
                </Button>
              </div>
            </>
          )}
        </aside>
      )}
    </>
  );
}
