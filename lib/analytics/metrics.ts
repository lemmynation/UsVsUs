import { uniqueDeliveries } from "./delivery";
/**
 * The design doc's decision metrics (§14), computed from recorded events. Pure:
 * events in, numbers out — so every definition below is unit-tested.
 */
import type { AnalyticsEvent, FeedbackEntry, FeedbackRating } from "@/lib/rooms/store";

export interface Rate {
  numerator: number;
  denominator: number;
  /** 0–1, or null when there's nothing to divide by yet. */
  value: number | null;
}

export interface Metrics {
  window: { from: string; to: string; days: number };
  funnel: Array<{ step: string; label: string; count: number }>;
  decision: {
    roomActivation: Rate;
    completion: Rate;
    invitesPerRoom: number | null;
    shareRate: Rate;
    replay7d: Rate;
    paidConversion: Rate;
    /** Finished rooms where the host started a rematch (engagement phase). */
    rematchRate: Rate;
    /** Live reactions sent per finished game. */
    reactionsPerGame: number | null;
  };
  /** Sprint 1 validation: where players come from, whether invites convert, and whether people return. */
  growth: Growth;
  /** Mutation Machine (UsVsUs 4.2 doc 11): does a match finish, and does anyone sit idle? */
  chaos: {
    matchesStarted: number;
    completion: Rate;
    medianMinutes: number | null;
    /** Seconds from a step opening to its first job coming in. */
    firstAction: Spread | null;
    /** Seconds from a step opening to each player's job coming in. */
    playerWait: Spread | null;
    /** Times the host skipped waiting, per started match. */
    skipsPerMatch: number | null;
    /** Drawings among the drawn or written contributions. */
    drawingShare: Rate;
    rematchRate: Rate;
    /** Finished rooms that shared their Group Wrapped. */
    shareRate: Rate;
    tvPairing: Rate;
  };
  health: {
    joinFailureRate: Rate;
    joinFailuresByReason: Array<{ reason: string; count: number }>;
    reconnects: { count: number; medianSeconds: number | null };
    paymentFailures: number;
    serverErrors: number;
    clientErrors: number;
    latency: Array<{ route: string; count: number; p50: number; p95: number }>;
    recentErrors: Array<{
      source: "server" | "client";
      message: string;
      path: string;
      count: number;
      lastSeen: string;
    }>;
  };
}

export interface Spread {
  median: number;
  p90: number;
}

export interface Growth {
  /** Visits (landing page and invite links) → rooms → finished games, per first-touch source. */
  sources: Array<{
    source: string;
    visits: number;
    roomsCreated: number;
    playersJoined: number;
    gamesFinished: number;
  }>;
  /** Room creators per home-page visitor (counts, not linked people). */
  visitToRoom: Rate;
  /** Rooms that shared an invite and got at least one player in afterwards. */
  inviteConversion: Rate;
  /** Joins credited to an invite link, per invite-link visit. */
  inviteOpenToJoin: Rate;
  /** Rooms that saw a pack (for sale, or "coming soon") and tapped interest or checkout. */
  premiumInterest: Rate;
  /** Hosts shown the priced "coming soon" card who tapped that they'd pay it. */
  priceInterest: Rate;
  retention: Retention;
}

export interface Retention {
  /** People whose first activity falls in the window (none in the look-back before it). */
  cohort: number;
  /** Came back on day 1 / 7 / 30 after their first day; only people that old are counted. */
  d1: Rate;
  d7: Rate;
  d30: Rate;
  /** Cohort members active on two or more different days. */
  returning: Rate;
}

/** Things a player does in a game (each recorded with their anonymous id). */
const ACTIVITY_EVENTS = new Set([
  "room_created",
  "player_joined",
  "game_started",
  "question_answered",
  "rematch_started",
  "chaos_match_started",
  "contribution_submitted",
]);

/**
 * Day-N retention: a person's first activity starts day 0; they count for day N if they did
 * anything in [N, N+1) days after it. People who can't have reached day N yet are left out.
 * `events` should reach back before `from` (the admin page loads 31 extra days) so returning
 * players aren't mistaken for new ones.
 */
export function computeRetention(events: AnalyticsEvent[], window: { from: Date; now: Date }): Retention {
  const first = new Map<string, number>();
  const activity = new Map<string, number[]>();
  for (const e of events) {
    if (!e.anonymousSessionId || !ACTIVITY_EVENTS.has(e.eventName)) continue;
    const t = Date.parse(e.createdAt);
    const id = e.anonymousSessionId;
    if (!first.has(id) || t < first.get(id)!) first.set(id, t);
    activity.set(id, [...(activity.get(id) ?? []), t]);
  }
  const from = window.from.getTime();
  const now = window.now.getTime();
  const cohort = [...first].filter(([, t]) => t >= from && t <= now);

  const dayN = (n: number): Rate => {
    let eligible = 0;
    let back = 0;
    for (const [id, start] of cohort) {
      if (start + (n + 1) * DAY_MS > now) continue;
      eligible++;
      if (activity.get(id)!.some((t) => t >= start + n * DAY_MS && t < start + (n + 1) * DAY_MS)) back++;
    }
    return rate(back, eligible);
  };
  const returning = cohort.filter(([id, start]) => activity.get(id)!.some((t) => t >= start + DAY_MS)).length;

  return { cohort: cohort.length, d1: dayN(1), d7: dayN(7), d30: dayN(30), returning: rate(returning, cohort.length) };
}

function growthMetrics(inWindow: AnalyticsEvent[], all: AnalyticsEvent[], window: { from: Date; now: Date }): Growth {
  const named = (name: string) => inWindow.filter((e) => e.eventName === name);
  const sourceOf = (e: AnalyticsEvent) => String(e.properties.source ?? "unknown");

  const rows = new Map<string, Growth["sources"][number]>();
  const row = (source: string) => {
    const r = rows.get(source) ?? { source, visits: 0, roomsCreated: 0, playersJoined: 0, gamesFinished: 0 };
    rows.set(source, r);
    return r;
  };
  for (const e of [...named("landing_view"), ...named("invite_opened")]) row(sourceOf(e)).visits++;
  const roomSource = new Map<string, string>();
  for (const e of named("room_created")) {
    row(sourceOf(e)).roomsCreated++;
    if (e.roomId) roomSource.set(e.roomId, sourceOf(e));
  }
  for (const e of named("player_joined")) row(sourceOf(e)).playersJoined++;
  const finishedRooms = new Set(named("game_completed").flatMap((e) => (e.roomId ? [e.roomId] : [])));
  for (const id of finishedRooms) if (roomSource.has(id)) row(roomSource.get(id)!).gamesFinished++;

  const landings = named("landing_view");
  const landingVisitors =
    new Set(landings.flatMap((e) => (e.anonymousSessionId ? [e.anonymousSessionId] : []))).size +
    landings.filter((e) => !e.anonymousSessionId).length;
  const creators = new Set(named("room_created").flatMap((e) => (e.anonymousSessionId ? [e.anonymousSessionId] : [])));

  // Invite conversion: a share followed by someone joining that same room.
  const firstShare = new Map<string, string>();
  for (const e of named("invite_shared")) {
    if (!e.roomId) continue;
    const prev = firstShare.get(e.roomId);
    if (!prev || e.createdAt < prev) firstShare.set(e.roomId, e.createdAt);
  }
  const convertedRooms = new Set(
    named("player_joined").flatMap((e) =>
      e.roomId && firstShare.has(e.roomId) && e.createdAt >= firstShare.get(e.roomId)! ? [e.roomId] : [],
    ),
  );
  const inviteJoins = named("player_joined").filter((e) => e.properties.source === "invite").length;

  const packRooms = new Set(named("premium_pack_viewed").flatMap((e) => (e.roomId ? [e.roomId] : [])));
  const interested = new Set(
    [...named("premium_interest"), ...named("premium_price_interest"), ...named("checkout_started")].flatMap((e) =>
      e.roomId && packRooms.has(e.roomId) ? [e.roomId] : [],
    ),
  );

  // Per host (their anonymous id), not per room: one keen host with three rooms counts once.
  const hosts = (list: AnalyticsEvent[]) =>
    new Set(list.flatMap((e) => (e.anonymousSessionId ? [e.anonymousSessionId] : [])));
  const pricedHosts = hosts(named("premium_pack_viewed").filter((e) => e.properties.comingSoon === true));
  const wouldPay = [...hosts(named("premium_price_interest"))].filter((id) => pricedHosts.has(id));

  return {
    sources: [...rows.values()].sort((a, b) => b.visits + b.roomsCreated - (a.visits + a.roomsCreated)),
    // First visits carry no player id yet, so this compares counts (it can pass 100% if people
    // bookmark the create page); it's still the trend to watch.
    visitToRoom: rate(creators.size, landingVisitors),
    inviteConversion: rate(convertedRooms.size, firstShare.size),
    inviteOpenToJoin: rate(inviteJoins, named("invite_opened").length),
    premiumInterest: rate(interested.size, packRooms.size),
    priceInterest: rate(wouldPay.length, pricedHosts.size),
    retention: computeRetention(all, window),
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const REPLAY_WINDOW_MS = 7 * DAY_MS;

export const rate = (numerator: number, denominator: number): Rate => ({
  numerator,
  denominator,
  value: denominator > 0 ? numerator / denominator : null,
});

/** Nearest-rank percentile of already-sorted numbers. */
export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1];
}

const spread = (values: number[]): Spread | null => {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return { median: percentile(sorted, 50), p90: percentile(sorted, 90) };
};

/** Mutation Machine numbers. A room can hold several matches (rematches), so each event belongs to the
 *  room's latest match started before it. */
function chaosMetrics(inWindow: AnalyticsEvent[]): Metrics["chaos"] {
  const named = (name: string) => inWindow.filter((e) => e.eventName === name);
  const starts = named("chaos_match_started").filter((e) => e.roomId);
  const startsByRoom = new Map<string, string[]>();
  for (const e of starts) startsByRoom.set(e.roomId!, [...(startsByRoom.get(e.roomId!) ?? []), e.createdAt]);
  for (const list of startsByRoom.values()) list.sort();
  const matchStart = (e: AnalyticsEvent) =>
    (startsByRoom.get(e.roomId ?? "") ?? []).filter((t) => t <= e.createdAt).at(-1);

  const completions = named("chaos_match_completed");
  const minutes = completions.flatMap((e) => {
    const start = matchStart(e);
    return start ? [(Date.parse(e.createdAt) - Date.parse(start)) / 60_000] : [];
  });

  const contributions = named("contribution_submitted");
  const waits: number[] = [];
  const firstByStep = new Map<string, number>();
  for (const e of contributions) {
    const seconds = Number(e.properties.secondsTaken);
    const start = matchStart(e);
    if (!Number.isFinite(seconds) || !start) continue; // recorded before secondsTaken existed
    waits.push(seconds);
    const key = `${e.roomId}|${start}|${String(e.properties.step)}`;
    firstByStep.set(key, Math.min(firstByStep.get(key) ?? Infinity, seconds));
  }

  const drawings = contributions.filter((e) => e.properties.medium === "drawing").length;
  const texts = contributions.filter((e) => e.properties.medium === "text").length;

  const finishedRooms = new Map<string, string>();
  for (const e of completions) {
    if (!e.roomId) continue;
    const prev = finishedRooms.get(e.roomId);
    if (!prev || e.createdAt < prev) finishedRooms.set(e.roomId, e.createdAt);
  }
  const rematched = new Set(
    named("rematch_started").flatMap((e) => {
      const done = e.roomId ? finishedRooms.get(e.roomId) : undefined;
      return done && e.createdAt >= done ? [e.roomId!] : [];
    }),
  );

  return {
    matchesStarted: starts.length,
    completion: rate(completions.length, starts.length),
    medianMinutes: minutes.length
      ? percentile(
          [...minutes].sort((a, b) => a - b),
          50,
        )
      : null,
    firstAction: spread([...firstByStep.values()]),
    playerWait: spread(waits),
    skipsPerMatch: starts.length ? named("chaos_step_skipped").length / starts.length : null,
    drawingShare: rate(drawings, drawings + texts),
    rematchRate: rate(rematched.size, finishedRooms.size),
    shareRate: rate(
      new Set(named("wrapped_shared").flatMap((e) => (e.roomId && finishedRooms.has(e.roomId) ? [e.roomId] : []))).size,
      finishedRooms.size,
    ),
    tvPairing: rate(named("party_screen_pair_approved").length, named("party_screen_pair_requested").length),
  };
}

export function computeMetrics(events: AnalyticsEvent[], window: { from: Date; now: Date }): Metrics {
  events = uniqueDeliveries(events);
  const fromIso = window.from.toISOString();
  const inWindow = events.filter((e) => e.createdAt >= fromIso);
  const named = (name: string) => inWindow.filter((e) => e.eventName === name);
  const roomsWith = (name: string) => new Set(named(name).flatMap((e) => (e.roomId ? [e.roomId] : [])));
  // First-time visitors have no session cookie yet: each of their events counts as one visit.
  const visitors = (name: string) => {
    const list = named(name);
    const known = new Set(list.flatMap((e) => (e.anonymousSessionId ? [e.anonymousSessionId] : [])));
    return known.size + list.filter((e) => !e.anonymousSessionId).length;
  };

  const created = roomsWith("room_created");
  const started = roomsWith("game_started");
  const completed = roomsWith("game_completed");
  // Mind Match rooms only: Mutation Machine shares are counted in its own section.
  const shared = new Set([...roomsWith("wrapped_shared")].filter((id) => completed.has(id)));
  const viewedPremium = roomsWith("premium_pack_viewed");
  const paid = roomsWith("purchase_succeeded");
  const joins = named("player_joined").length;
  // Games, not rooms: a room that rematched finished more than one.
  const completedGames = named("game_completed").length;

  // Replay: of the people who played a finished game, how many started their own room
  // within 7 days. Only people whose 7-day window has fully passed are counted.
  const completedAt = new Map<string, string>();
  for (const e of events) {
    if (e.eventName === "game_completed" && e.roomId && e.createdAt >= fromIso) {
      const prev = completedAt.get(e.roomId);
      if (!prev || e.createdAt < prev) completedAt.set(e.roomId, e.createdAt);
    }
  }
  const firstFinish = new Map<string, number>();
  for (const e of events) {
    const done = e.roomId ? completedAt.get(e.roomId) : undefined;
    if (!done || !e.anonymousSessionId) continue;
    if (e.eventName !== "room_created" && e.eventName !== "player_joined") continue;
    const t = new Date(done).getTime();
    const prev = firstFinish.get(e.anonymousSessionId);
    if (prev === undefined || t < prev) firstFinish.set(e.anonymousSessionId, t);
  }
  const roomsCreatedBy = new Map<string, number[]>();
  for (const e of events) {
    if (e.eventName !== "room_created" || !e.anonymousSessionId) continue;
    const list = roomsCreatedBy.get(e.anonymousSessionId) ?? [];
    list.push(new Date(e.createdAt).getTime());
    roomsCreatedBy.set(e.anonymousSessionId, list);
  }
  let matured = 0;
  let replayed = 0;
  for (const [person, finishedAt] of firstFinish) {
    if (finishedAt + REPLAY_WINDOW_MS > window.now.getTime()) continue;
    matured++;
    const cameBack = (roomsCreatedBy.get(person) ?? []).some(
      (t) => t > finishedAt && t <= finishedAt + REPLAY_WINDOW_MS,
    );
    if (cameBack) replayed++;
  }

  const joinFailures = named("join_failed");
  const byReason = new Map<string, number>();
  for (const e of joinFailures) {
    const reason = String(e.properties.reason ?? "unknown");
    byReason.set(reason, (byReason.get(reason) ?? 0) + 1);
  }
  // A taken or too-long nickname is a typo the player fixes, not a failed join.
  const hardJoinFailures = joinFailures.filter(
    (e) => !String(e.properties.reason ?? "").startsWith("nickname_"),
  ).length;

  const reconnectSeconds = named("connection_restored")
    .map((e) => Number(e.properties.seconds))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);

  const timings = new Map<string, number[]>();
  for (const e of named("api_timing")) {
    const route = String(e.properties.route ?? "unknown");
    const ms = Number(e.properties.ms);
    if (!Number.isFinite(ms)) continue;
    const list = timings.get(route) ?? [];
    list.push(ms);
    timings.set(route, list);
  }

  const errorGroups = new Map<string, Metrics["health"]["recentErrors"][number]>();
  for (const e of [...named("server_error"), ...named("client_error")]) {
    const source = e.eventName === "server_error" ? ("server" as const) : ("client" as const);
    const message = String(e.properties.message ?? "");
    const path = String(e.properties.path ?? "");
    const key = `${source}|${message}|${path}`;
    const g = errorGroups.get(key) ?? { source, message, path, count: 0, lastSeen: e.createdAt };
    g.count++;
    if (e.createdAt > g.lastSeen) g.lastSeen = e.createdAt;
    errorGroups.set(key, g);
  }

  return {
    window: {
      from: fromIso,
      to: window.now.toISOString(),
      days: Math.round((window.now.getTime() - window.from.getTime()) / DAY_MS),
    },
    funnel: [
      { step: "landing_view", label: "Visited", count: visitors("landing_view") },
      { step: "mode_selected", label: "Picked a mode", count: visitors("mode_selected") },
      { step: "room_created", label: "Created a room", count: created.size },
      { step: "game_started", label: "Started a game", count: started.size },
      { step: "game_completed", label: "Finished a game", count: completed.size },
      { step: "wrapped_shared", label: "Shared results", count: shared.size },
    ],
    decision: {
      roomActivation: rate(started.size, created.size),
      completion: rate(completed.size, started.size),
      invitesPerRoom: created.size > 0 ? joins / created.size : null,
      shareRate: rate(shared.size, completed.size),
      replay7d: rate(replayed, matured),
      paidConversion: rate(paid.size, viewedPremium.size),
      rematchRate: rate([...roomsWith("rematch_started")].filter((id) => completed.has(id)).length, completed.size),
      reactionsPerGame: completedGames > 0 ? named("reaction_sent").length / completedGames : null,
    },
    growth: growthMetrics(inWindow, events, window),
    chaos: chaosMetrics(inWindow),
    health: {
      joinFailureRate: rate(hardJoinFailures, hardJoinFailures + joins),
      joinFailuresByReason: [...byReason]
        .map(([reason, count]) => ({ reason, count }))
        .sort((a, b) => b.count - a.count),
      reconnects: {
        count: reconnectSeconds.length,
        medianSeconds: reconnectSeconds.length ? percentile(reconnectSeconds, 50) : null,
      },
      paymentFailures: named("purchase_failed").length,
      serverErrors: named("server_error").length,
      clientErrors: named("client_error").length,
      latency: [...timings]
        .map(([route, list]) => {
          const sorted = [...list].sort((a, b) => a - b);
          return { route, count: sorted.length, p50: percentile(sorted, 50), p95: percentile(sorted, 95) };
        })
        .sort((a, b) => b.p95 - a.p95),
      recentErrors: [...errorGroups.values()].sort((a, b) => b.lastSeen.localeCompare(a.lastSeen)).slice(0, 15),
    },
  };
}

export interface FeedbackSummary {
  count: number;
  /** 1–4, or null with no ratings yet. */
  average: number | null;
  /** Counts for ratings 4, 3, 2, 1 (best first). */
  byRating: Array<{ rating: FeedbackRating; count: number }>;
  /** Count and average per game, for games with at least one rating. */
  byGame: Array<{ game: FeedbackEntry["game"]; count: number; average: number }>;
  recentComments: Array<{
    rating: FeedbackRating;
    mode: string;
    game: FeedbackEntry["game"];
    comment: string;
    createdAt: string;
  }>;
}

/** Beta feedback for the dashboard: rating spread, average and the latest comments. */
export function summarizeFeedback(entries: FeedbackEntry[], maxComments = 20): FeedbackSummary {
  const ratings: FeedbackRating[] = [4, 3, 2, 1];
  const total = entries.reduce((sum, e) => sum + e.rating, 0);
  return {
    count: entries.length,
    average: entries.length ? total / entries.length : null,
    byRating: ratings.map((rating) => ({ rating, count: entries.filter((e) => e.rating === rating).length })),
    byGame: (["mind_match", "mutation_machine"] as const).flatMap((game) => {
      const list = entries.filter((e) => e.game === game);
      return list.length
        ? [{ game, count: list.length, average: list.reduce((n, e) => n + e.rating, 0) / list.length }]
        : [];
    }),
    recentComments: entries
      .filter((e): e is FeedbackEntry & { comment: string } => !!e.comment)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, maxComments)
      .map(({ rating, mode, game, comment, createdAt }) => ({ rating, mode, game, comment, createdAt })),
  };
}
