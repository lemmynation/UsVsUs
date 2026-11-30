import { describe, expect, it } from "vitest";
import { computeMetrics, computeRetention } from "@/lib/analytics/metrics";
import type { AnalyticsEvent } from "@/lib/rooms/store";

const at = (d: number, h = 12) => new Date(Date.UTC(2026, 10, d, h)).toISOString(); // November 2026
function ev(eventName: string, createdAt: string, opts: Partial<AnalyticsEvent> = {}): AnalyticsEvent {
  return { eventName, createdAt, anonymousSessionId: null, roomId: null, properties: {}, ...opts };
}

describe("acquisition and invites", () => {
  const FROM = new Date(Date.UTC(2026, 10, 1));
  const NOW = new Date(Date.UTC(2026, 10, 30));
  const events = [
    ev("landing_view", at(2), { properties: { source: "facebook" } }),
    ev("landing_view", at(2), { properties: { source: "facebook" } }),
    ev("landing_view", at(2), { properties: { source: "direct" } }),
    ev("room_created", at(2), { roomId: "A", anonymousSessionId: "h1", properties: { source: "facebook" } }),
    ev("invite_shared", at(2, 13), { roomId: "A" }),
    ev("invite_opened", at(2, 14), { properties: { source: "invite" } }),
    ev("invite_opened", at(2, 14), { properties: { source: "invite" } }),
    ev("player_joined", at(2, 15), { roomId: "A", anonymousSessionId: "g1", properties: { source: "invite" } }),
    ev("game_completed", at(2, 16), { roomId: "A" }),
    // Room B shared an invite, nobody came.
    ev("room_created", at(3), { roomId: "B", anonymousSessionId: "h2", properties: { source: "direct" } }),
    ev("invite_shared", at(3), { roomId: "B" }),
    // Room C: a player joined before any share (typed the code) — not invite conversion.
    ev("player_joined", at(4, 10), { roomId: "C", anonymousSessionId: "g2" }),
    ev("invite_shared", at(4, 11), { roomId: "C" }),
    // Pack interest: A saw the pack and tapped, B only saw it.
    ev("premium_pack_viewed", at(2), { roomId: "A" }),
    ev("premium_interest", at(2), { roomId: "A" }),
    ev("premium_pack_viewed", at(3), { roomId: "B" }),
    // Price interest, per host: h1 saw the priced card twice and would pay; h2 only liked the pack.
    ev("premium_pack_viewed", at(5), { roomId: "A", anonymousSessionId: "h1", properties: { comingSoon: true } }),
    ev("premium_pack_viewed", at(6), { roomId: "D", anonymousSessionId: "h1", properties: { comingSoon: true } }),
    ev("premium_price_interest", at(6), { roomId: "D", anonymousSessionId: "h1" }),
    ev("premium_pack_viewed", at(6), { roomId: "E", anonymousSessionId: "h2", properties: { comingSoon: true } }),
    ev("premium_interest", at(6), { roomId: "E", anonymousSessionId: "h2" }),
  ];
  const { growth } = computeMetrics(events, { from: FROM, now: NOW });

  it("reports visits, rooms, joins and finished games per source", () => {
    const facebook = growth.sources.find((s) => s.source === "facebook");
    expect(facebook).toEqual({ source: "facebook", visits: 2, roomsCreated: 1, playersJoined: 0, gamesFinished: 1 });
    expect(growth.sources.find((s) => s.source === "invite")).toMatchObject({ visits: 2, playersJoined: 1 });
    expect(growth.sources.find((s) => s.source === "unknown")).toMatchObject({ playersJoined: 1 }); // pre-tracking join
  });

  it("counts room creators per home-page visitor", () => {
    expect(growth.visitToRoom).toEqual({ numerator: 2, denominator: 3, value: 2 / 3 });
  });

  it("counts a room as converted only when someone joined after the invite went out", () => {
    expect(growth.inviteConversion).toEqual({ numerator: 1, denominator: 3, value: 1 / 3 });
    expect(growth.inviteOpenToJoin).toEqual({ numerator: 1, denominator: 2, value: 0.5 });
  });

  it("counts pack interest among rooms that were shown a pack", () => {
    expect(growth.premiumInterest).toEqual({ numerator: 3, denominator: 4, value: 0.75 });
  });

  it("counts price interest per host, apart from general interest", () => {
    expect(growth.priceInterest).toEqual({ numerator: 1, denominator: 2, value: 0.5 });
  });
});

describe("retention", () => {
  const FROM = new Date(Date.UTC(2026, 9, 1)); // 1 Oct
  const NOW = new Date(Date.UTC(2026, 10, 15)); // 15 Nov
  const oct = (d: number, h = 12) => new Date(Date.UTC(2026, 9, d, h)).toISOString();
  const events = [
    // Ana: first plays 2 Oct, back on day 1 and day 7 → counted in D1 and D7, not D30.
    ev("room_created", oct(2), { anonymousSessionId: "ana" }),
    ev("game_started", oct(3, 13), { anonymousSessionId: "ana" }),
    ev("question_answered", oct(9, 15), { anonymousSessionId: "ana" }),
    // Ben: one evening only.
    ev("player_joined", oct(2), { anonymousSessionId: "ben" }),
    ev("question_answered", oct(2, 20), { anonymousSessionId: "ben" }),
    // Cy: first plays 3 Oct, back on day 30.
    ev("player_joined", oct(3), { anonymousSessionId: "cy" }),
    ev("question_answered", new Date(Date.UTC(2026, 10, 2, 14)).toISOString(), { anonymousSessionId: "cy" }),
    // Dee: was playing before the window → not a new player.
    ev("player_joined", "2026-09-20T12:00:00.000Z", { anonymousSessionId: "dee" }),
    ev("player_joined", oct(5), { anonymousSessionId: "dee" }),
    // Eve: started 14 Nov — too new for D1 (needs a full day 1).
    ev("room_created", new Date(Date.UTC(2026, 10, 14, 18)).toISOString(), { anonymousSessionId: "eve" }),
    // Page views don't count as playing.
    ev("landing_view", oct(4), { anonymousSessionId: "ben" }),
  ];
  const r = computeRetention(events, { from: FROM, now: NOW });

  it("only counts people whose first activity is in the window", () => {
    expect(r.cohort).toBe(4); // ana, ben, cy, eve
  });

  it("measures day 1, 7 and 30 among people old enough", () => {
    expect(r.d1).toEqual({ numerator: 1, denominator: 3, value: 1 / 3 }); // eve too new
    expect(r.d7).toEqual({ numerator: 1, denominator: 3, value: 1 / 3 });
    expect(r.d30).toEqual({ numerator: 1, denominator: 3, value: 1 / 3 }); // cy came back on day 30
  });

  it("counts returning players on a later day", () => {
    expect(r.returning).toEqual({ numerator: 2, denominator: 4, value: 0.5 }); // ana, cy
  });
});
