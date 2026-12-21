import { expect, it } from "vitest";
import { ownerReport } from "@/lib/analytics/owner-report";
import { MemoryRoomStore } from "@/lib/rooms/memory-store";
import type { AnalyticsEvent } from "@/lib/rooms/store";
const now = new Date("2026-12-20T00:00:00Z"),
  from = new Date("2026-12-01T00:00:00Z");
const visitor = "5".repeat(32);
function row(
  eventName: string,
  props: Record<string, unknown> = {},
  roomId: string | null = "private-room",
): AnalyticsEvent {
  return {
    eventName,
    properties: { schema: 2, cohort: "qa", visitor, source: "facebook", ...props },
    anonymousSessionId: "functional",
    roomId,
    createdAt: "2026-12-04T00:00:00Z",
  };
}
it("separates repeat games, anonymous views and evidence, strips private values and rejects arbitrary output labels", () => {
  const landing = row("landing_view", { eventId: "retry" });
  const rows = [
    landing,
    landing,
    row("landing_view", { schema: undefined, source: "private-value" }),
    row("room_created", { mode: "circle" }),
    row("player_joined", { eligible: true }),
    row("game_started"),
    row("game_completed"),
    row("rematch_started"),
    row("game_started"),
    row("game_abandoned"),
  ];
  const r = ownerReport(rows, from, now, { mode: "not-a-mode" });
  expect(r).toMatchObject({
    visitors: 1,
    landings: 2,
    unknown: 1,
    replays: 1,
    starts: 2,
    completed: 1,
    qualified: 1,
    repeats: 1,
    missingStarts: 0,
    historyComplete: false,
  });
  expect(r.bySource.find((x) => x.source === "facebook")).toMatchObject({ rooms: 1, starts: 2, finishes: 1 });
  expect(r.journey.find((x) => x.label === "Rooms seen ready")?.count).toBe(1);
  expect(ownerReport(rows, from, now, { cohort: "exclude_tests" })).toMatchObject({
    visitors: 0,
    landings: 1,
    unknown: 1,
    starts: 0,
  });
  expect(ownerReport(rows, from, now, { mode: "circle" }).starts).toBe(2);
  for (const privateValue of ["private-value", "private-room", "functional", visitor, "not-a-mode"])
    expect(JSON.stringify(r)).not.toContain(privateValue);
});
it("bounds dimensions, flags mismatches, distinguishes guard responses and holds back incomplete retention", () => {
  const dims = {
    mode: "couple",
    experience: "quick_party",
    playerCount: 2,
    platform: "mobile",
    build: "abcd1234",
    campaign: "christmas_2026",
  };
  const rows = [
    row("game_completed", dims),
    row("api_timing", { route: "start_game", status: 409, ms: 42, reason: "stale_state" }),
    row("api_timing", { status: 429, ms: 80 }),
    row("api_timing", { status: 200, ms: 40 }),
  ];
  const r = ownerReport(rows, from, now, {}, true);
  expect(r).toMatchObject({
    historyComplete: false,
    missingStarts: 1,
    health: { limits: 1, conflicts: 1, stale: 1, p50: "42 ms", p95: "80 ms", success: "33.3%" },
  });
  expect(
    ownerReport(rows, from, now, {
      size: "2",
      mode: "couple",
      experience: "quick_party",
      platform: "mobile",
      build: "abcd1234",
      campaign: "christmas_2026",
      cohort: "qa",
    }).completed,
  ).toBe(1);
  expect(ownerReport(rows, from, now, { size: "3–5" }).completed).toBe(0);
});
it("retained totals reflect records separately from event delivery", async () => {
  const store = new MemoryRoomStore();
  await store.createRoom({
    host: { nickname: "Private", sessionTokenHash: "secret" },
    mode: "circle",
    name: null,
    joinCode: "ABCDE",
    now: from.toISOString(),
    expiresAt: "2026-12-10T00:00:00Z",
  });
  expect(await store.retainedCounts(now.toISOString())).toEqual({
    rooms: 1,
    players: 1,
    sessions: 0,
    finished: 0,
    matches: 0,
    recaps: 0,
    expired: 1,
    payments: 0,
    entitlements: 0,
  });
  expect(await store.listEvents(from.toISOString(), 10)).toEqual([]);
});

it("requires observation history, mature days and browser identity for retention", () => {
  const before = { ...row("room_created"), createdAt: "2026-10-30T00:00:00Z" };
  const first = row("player_joined");
  const back = { ...first, createdAt: "2026-12-05T00:00:00Z" };
  const rows = [
    before,
    { ...first, properties: { ...first.properties, visitor: "6".repeat(32) } },
    { ...back, properties: { ...back.properties, visitor: "6".repeat(32) } },
  ];
  const report = ownerReport(rows, from, now, {});
  expect(report.historyComplete).toBe(true);
  expect(report.retention.d1).toMatchObject({ numerator: 1, denominator: 1 });
  expect(report.retention.d30.value).toBeNull();
  expect(ownerReport(rows, from, now, {}, true).historyComplete).toBe(false);
});

it("credits opens and joins to the same consenting browser in time order", () => {
  const early = { ...row("player_joined"), createdAt: "2026-12-03T00:00:00Z" };
  const open = row("invite_opened", { source: "invite" });
  const join = { ...row("player_joined", { source: "invite" }), createdAt: "2026-12-05T00:00:00Z" };
  const r = ownerReport([early, open, join, join], from, now, {});
  expect(r.inviteConversion).toEqual({ numerator: 1, denominator: 1 });
  expect(ownerReport([early, open], from, now, {}).inviteConversion.numerator).toBe(0);
  expect(r.bySource.find((v) => v.source === "invite")).toMatchObject({ views: 1, browsers: 1, joins: 2 });
});
