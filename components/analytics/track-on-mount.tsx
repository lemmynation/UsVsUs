"use client";

import { useEffect, useRef } from "react";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE_SECONDS,
  attributionFor,
  attributionProperties,
  encodeAttribution,
} from "@/lib/analytics/attribution";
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
    if (sent.current) return;
    sent.current = true;
    if (!withSource) return trackClient(event, undefined, roomId);
    const visit = attributionFor(window.location.search, document.referrer, window.location.hostname);
    try {
      if (!document.cookie.split("; ").some((c) => c.startsWith(`${ATTRIBUTION_COOKIE}=`))) {
        const secure = window.location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${ATTRIBUTION_COOKIE}=${encodeURIComponent(encodeAttribution(visit))}; Max-Age=${ATTRIBUTION_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
      }
    } catch {
      // Cookies blocked: the visit is still counted, just not linked to a later room.
    }
    trackClient(event, attributionProperties(visit), roomId);
  }, [event, withSource, roomId]);
  return null;
}
