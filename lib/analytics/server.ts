import "server-only";
import { cookies, headers } from "next/headers";
import { getRoomStore } from "@/lib/rooms/server";
import { ATTRIBUTION_COOKIE, attributionProperties, decodeAttribution } from "./attribution";
import { deployment, delivery, linkage } from "./evidence";
import { CONSENT_COOKIE, VISIT, VISITOR } from "./preferences";
import { analyticsIdFromHash } from "@/lib/session-token";
import type { ClientEventName, ServerEventName } from "./events";

/** Where this player first came from (source/medium/campaign), as event properties. Route Handlers only. */
export async function sourceProperties(): Promise<Record<string, string>> {
  try {
    const jar = await cookies();
    const h = await headers();
    if (h.get("sec-gpc") === "1" || h.get("dnt") === "1" || jar.get(CONSENT_COOKIE)?.value !== "allow") return {};
    const touch = decodeAttribution(jar.get(ATTRIBUTION_COOKIE)?.value);
    return attributionProperties(touch);
  } catch {
    return {};
  }
}

async function optionalContext() {
  try {
    const jar = await cookies();
    const h = await headers();
    const allowed = h.get("sec-gpc") !== "1" && h.get("dnt") !== "1" && jar.get(CONSENT_COOKIE)?.value === "allow";
    if (!allowed) return {};
    return {
      ...attributionProperties(decodeAttribution(jar.get(ATTRIBUTION_COOKIE)?.value)),
      ...linkage(allowed, jar.get(VISITOR)?.value, jar.get(VISIT)?.value, h.get("sec-ch-ua-mobile")),
    };
  } catch {
    return {};
  }
}

/** Fire-and-forget: analytics must never break a game action. */
export async function track(
  eventName: ServerEventName | ClientEventName,
  opts: {
    eventId?: string;
    sessionHash?: string | null;
    roomId?: string | null;
    properties?: Record<string, unknown>;
  } = {},
): Promise<void> {
  try {
    const operational = [
      "api_timing",
      "connection_restored",
      "client_error",
      "server_error",
      "owner_report_viewed",
      "purchase_succeeded",
      "purchase_failed",
      "pack_restored",
      "checkout_started",
    ].includes(eventName);
    const optional = operational ? {} : await optionalContext();
    await getRoomStore().recordEvent({
      anonymousSessionId: opts.sessionHash ? analyticsIdFromHash(opts.sessionHash) : null,
      roomId: opts.roomId ?? null,
      eventName,
      properties: {
        ...optional,
        ...opts.properties,
        ...deployment(process.env),
        eventId: delivery(eventName, opts.eventId),
      },
      createdAt: new Date().toISOString(),
    });
  } catch {
    console.error("[analytics] failed to record", eventName);
  }
}
