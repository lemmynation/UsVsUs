import type { AnalyticsEvent } from "@/lib/rooms/store";

/** The append-only event table may include retries. Only v2 envelopes carry event identities. */
export function uniqueDeliveries(rows: AnalyticsEvent[]) {
  const seen = new Set<string>();
  return rows.filter(({ eventName, properties: p }) => {
    if (p.schema !== 2 || typeof p.eventId !== "string" || !p.eventId) return true;
    const key = eventName + ":" + p.eventId;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
