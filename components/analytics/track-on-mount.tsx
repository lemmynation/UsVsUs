"use client";

import { useEffect, useRef } from "react";
import { attributionProperties } from "@/lib/analytics/attribution";
import { preference, preferenceChange, touches } from "@/lib/analytics/preferences";
import type { ClientEventName } from "@/lib/analytics/events";
import { trackClient } from "@/lib/client-api";

/**
 * Reports a page view once. With `withSource`, the event carries where this visit came from,
 * and a first visit also remembers it (30 days) so the room this person creates or joins
 * can be credited to the same source.
 */
export function TrackOnMount({
  event,
  withSource = false,
  roomId,
}: {
  event: ClientEventName;
  withSource?: boolean;
  roomId?: string;
}) {
  // Once per page view: React runs effects twice in development, which would count every visit twice.
  const sent = useRef(false);
  useEffect(() => {
    const report = () => {
      if (event === "invite_opened" && new URLSearchParams(location.search).get("entry") === "code") return;
      if (sent.current || preference() !== "allow") return;
      try {
        const source = withSource ? attributionProperties(touches().session) : undefined;
        sent.current = true;
        trackClient(event, source, roomId);
      } catch {
        /* storage unavailable */
      }
    };
    report();
    window.addEventListener(preferenceChange, report);
    return () => window.removeEventListener(preferenceChange, report);
  }, [event, withSource, roomId]);
  return null;
}
