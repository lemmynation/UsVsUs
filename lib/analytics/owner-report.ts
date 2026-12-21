import type { AnalyticsEvent as Row } from "@/lib/rooms/store";
import { campaignValues, approved } from "./campaign";
import { cohorts } from "./evidence";
import { uniqueDeliveries } from "./delivery";
import { computeRetention } from "./metrics";

const missing = "unknown";
const sources = (e: Row) => approved("source", String(e.properties.source)) ?? missing;
const browser = (e: Row) =>
  e.properties.schema === 2 && typeof e.properties.visitor === "string" && /^[a-f0-9]{32}$/.test(e.properties.visitor)
    ? e.properties.visitor
    : null;
const distinct = (events: Row[], key: (e: Row) => string | null) =>
  new Set(events.map(key).filter((id): id is string => !!id));
const rooms = (events: Row[]) => distinct(events, (e) => e.roomId);
const isStart = (e: Row) => e.eventName === "game_started" || e.eventName === "chaos_match_started";
const isFinish = (e: Row) => e.eventName === "game_completed" || e.eventName === "chaos_match_completed";
const cohortOf = (e: Row) =>
  e.properties.schema === 2 ? (cohorts.find((c) => e.properties.cohort === c) ?? missing) : missing;
const buildOf = (e: Row) =>
  e.properties.schema === 2 && /^[a-f0-9]{7,12}$/.test(String(e.properties.build))
    ? String(e.properties.build)
    : missing;

export function ownerReport(
  rows: Row[],
  from: Date,
  now: Date,
  params: Record<string, string | undefined>,
  capped = false,
) {
  const controls = {
    cohort: ["exclude_tests", ...cohorts],
    experience: ["quick_party", "chain_reactions", missing],
    mode: ["couple", "friends", "circle", missing],
    size: ["2", "3–5", "6–10", missing],
    platform: ["mobile", "non_mobile", missing],
    build: [missing, ...[...new Set(rows.map(buildOf))].filter((b) => b !== missing).slice(-59)],
    campaign: [...campaignValues.campaign, missing],
  };
  type Key = keyof typeof controls;
  const keys = Object.keys(controls) as Key[];
  const selected = Object.fromEntries(keys.map((k) => [k, controls[k].find((v) => v === params[k]) ?? ""]));
  const all = uniqueDeliveries(
    rows.filter((e) => e.eventName !== "owner_report_viewed" && Date.parse(e.createdAt) <= now.getTime()),
  );
  const context = new Map<string, Row["properties"]>();
  for (const e of all) if (e.eventName === "room_created" && e.roomId) context.set(e.roomId, e.properties);
  const matched = all.filter((e) => {
    const p = e.properties,
      room = e.roomId ? context.get(e.roomId) : undefined;
    const count = Number(p.playerCount);
    const size = count === 2 ? "2" : count >= 3 && count <= 5 ? "3–5" : count >= 6 && count <= 10 ? "6–10" : missing;
    const cohort = cohortOf(e);
    const values = {
      cohort,
      experience: p.experience ?? room?.experience ?? missing,
      mode: p.mode ?? room?.mode ?? missing,
      size,
      platform: p.platform ?? missing,
      build: buildOf(e),
      campaign: approved("campaign", String(p.campaign)) ?? missing,
    };
    return keys.every(
      (k) =>
        !selected[k] ||
        (k === "cohort" && selected[k] === "exclude_tests"
          ? ["controlled_external", "verified_external", "unknown"].includes(cohort)
          : values[k] === selected[k]),
    );
  });
  const inside = (r: Row) => Date.parse(r.createdAt) >= from.getTime();
  const events = matched.filter(inside);
  const named = (...names: string[]) => events.filter((e) => names.includes(e.eventName));
  const count = (...names: string[]) => named(...names).length;
  const starts = events.filter(isStart),
    finishes = events.filter(isFinish);
  const landing = named("landing_view"),
    created = named("room_created");
  const joins = named("player_joined");
  const startedRooms = rooms(starts);
  const timings = named("api_timing").filter((e) => Number.isInteger(e.properties.status));
  const attempts = timings.filter((e) => ["start_game", "chaos_start"].includes(String(e.properties.route)));
  const good = (e: Row) => Number(e.properties.status) >= 200 && Number(e.properties.status) < 300;
  const conflicts = timings.filter((e) => e.properties.status === 409);
  const times = timings
    .map((e) => Number(e.properties.ms))
    .filter((ms) => Number.isFinite(ms) && ms >= 0)
    .sort((a, b) => a - b);
  const latency = (p: number) => (times.length ? times[Math.ceil(p * times.length) - 1] + " ms" : "Unavailable");
  // Use the creator's first touch. Never join a different browser's campaign by its nickname or device.
  const opened = named("invite_opened");
  const arrivals = [...landing, ...opened];
  function linked(first: Row[], later: Row[]) {
    const firstAt = new Map<string, number>();
    for (const row of first) {
      const id = browser(row);
      if (id) firstAt.set(id, Math.min(firstAt.get(id) ?? Infinity, Date.parse(row.createdAt)));
    }
    const converted = distinct(
      later.filter((row) => Date.parse(row.createdAt) >= (firstAt.get(browser(row) ?? "") ?? Infinity)),
      browser,
    );
    return { numerator: converted.size, denominator: firstAt.size };
  }
  const bySource = [...new Set([...created, ...arrivals, ...joins].map(sources))]
    .map((source) => {
      const views = arrivals.filter((e) => sources(e) === source);
      const hosted = created.filter((e) => sources(e) === source && browser(e));
      const ids = rooms(hosted);
      return {
        source,
        views: views.length,
        browsers: distinct(views, browser).size,
        rooms: ids.size,
        joins: joins.filter((e) => sources(e) === source && browser(e)).length,
        starts: starts.filter((e) => e.roomId && ids.has(e.roomId)).length,
        finishes: finishes.filter((e) => e.roomId && ids.has(e.roomId)).length,
      };
    })
    .sort((a, b) => b.views - a.views);
  const played = matched.map((e) => ({ ...e, anonymousSessionId: browser(e) }));
  const retention = computeRetention(played, { from, now });
  const cohortsByName = cohorts.map((c) => ({ label: c, count: events.filter((e) => cohortOf(e) === c).length }));
  const startsByPerson = new Map<string, number>();
  for (const e of starts) {
    const id = browser(e);
    if (id) startsByPerson.set(id, (startsByPerson.get(id) ?? 0) + 1);
  }
  const series = (items: [string, number][]) => items.map(([label, n]) => ({ label, count: n }));
  const rate = (a: number, b: number) => (b > 0 ? ((100 * a) / b).toFixed(1) + "%" : "Unavailable");
  const success = timings.filter(good).length;
  const oldest = all.find((e) => e.properties.schema === 2)?.createdAt;
  const historyComplete = !!oldest && Date.parse(oldest) <= from.getTime() - 31 * 86400000 && !capped;
  return {
    controls,
    selected,
    capped,
    filtered: keys.some((k) => !!selected[k]),
    historyComplete,
    retention,
    cohortsByName,
    bySource,
    visitToRoom: linked(landing, created),
    inviteConversion: linked(opened, joins),
    visitors: distinct(events, browser).size,
    unknown: landing.filter((e) => !browser(e)).length,
    landings: landing.length,
    identified: distinct(landing, browser).size,
    created: rooms(created).size,
    attributed: created.filter((e) => browser(e) && sources(e) !== missing).length,
    starts: starts.length,
    completed: finishes.length,
    qualified: startedRooms.size,
    repeats: [...startsByPerson.values()].filter((n) => n > 1).length,
    missingStarts: finishes.filter((e) => !e.roomId || !startedRooms.has(e.roomId)).length,
    replays:
      rows.filter((e) => inside(e) && Date.parse(e.createdAt) <= now.getTime() && e.eventName !== "owner_report_viewed")
        .length - all.filter(inside).length,
    journey: series([
      ["Landing views", landing.length],
      ["Create submissions", count("creation_initiated")],
      ["Created a room", rooms(created).size],
      ["Invite opens", count("invite_opened")],
      ["New joins", joins.length],
      ["Rooms seen ready", rooms(joins.filter((e) => e.properties.eligible === true)).size],
      ["Start responses", attempts.length],
      ["Rejected starts", attempts.filter((e) => !good(e)).length],
      ["Games started", starts.length],
      ["Rounds opened", count("round_entered")],
      ["Answers accepted", count("question_answered")],
      ["Reveals entered", count("reveal_entered")],
      ["Reveals advanced", count("reveal_advanced")],
      ["Early ends", count("game_abandoned")],
      ["Leave requests accepted", count("player_exited")],
      ["Mind Match completions", count("game_completed")],
      ["Result views", count("wrapped_viewed")],
      ["Results shared", count("wrapped_shared")],
      ["Reopened rooms", count("rematch_started")],
      ["Rating writes", count("feedback_submitted")],
    ]),
    mutation: series([
      ["Starts", count("chaos_match_started")],
      ["Contributions", count("contribution_submitted")],
      ["Host skips", count("chaos_step_skipped")],
      ["Recaps", count("chaos_match_completed")],
    ]),
    health: {
      samples: timings.length,
      success: rate(success, timings.length),
      errors: rate(timings.length - success, timings.length),
      p50: latency(0.5),
      p95: latency(0.95),
      conflicts: conflicts.length,
      stale: conflicts.filter((e) => e.properties.reason === "stale_state").length,
      limits: timings.filter((e) => e.properties.status === 429).length,
      reconnects: count("connection_restored"),
      faults: count("server_error", "client_error"),
    },
    commerce: series([
      ["Pack views", count("premium_pack_viewed")],
      ["Pack interest", count("premium_interest")],
      ["Price interest", count("premium_price_interest")],
      ["Checkout attempts", count("checkout_started")],
      ["Purchase signals", count("purchase_succeeded")],
      ["Restore signals", count("pack_restored")],
    ]),
  };
}
