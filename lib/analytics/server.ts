import "server-only";
import { cookies } from "next/headers";
import { getRoomStore } from "@/lib/rooms/server";
import { ATTRIBUTION_COOKIE, attributionProperties, decodeAttribution } from "./attribution";
import { analyticsIdFromHash } from "@/lib/session-token";
import type { ClientEventName, ServerEventName } from "./events";

/** Where this player first came from (source/medium/campaign), as event properties. Route Handlers only. */
export async function sourceProperties(): Promise<Record<string, string>> {
  try {
    return attributionProperties(decodeAttribution((await cookies()).get(ATTRIBUTION_COOKIE)?.value));
  } catch {
    return {};
  }
}

/** Fire-and-forget: analytics must never break a game action. */
export async function track(
  eventName: ServerEventName | ClientEventName,
  opts: { sessionHash?: string | null; roomId?: string | null; properties?: Record<string, unknown> } = {},
): Promise<void> {
  try {
    await getRoomStore().recordEvent({
      anonymousSessionId: opts.sessionHash ? analyticsIdFromHash(opts.sessionHash) : null,
      roomId: opts.roomId ?? null,
      eventName,
      properties: opts.properties ?? {},
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[analytics] failed to record", eventName, error);
  }
}
