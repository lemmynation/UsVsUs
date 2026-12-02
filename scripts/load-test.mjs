// Capacity check for event packages: R rooms × P players play a full Mind Match game at once, every
// phone polling like the real client (every 2 s), and we time each request. Run it against a local
// production build with in-memory rooms. It refuses other hosts unless --allow-remote (never point it
// at production: it would flood the beta metrics).
//
//   npm run build && ROOM_STORE=memory RATE_LIMITS=off npx next start --port 3600
//   node scripts/load-test.mjs http://localhost:3600 --rooms 3 --players 10
const args = process.argv.slice(2);
const base = args.find((a) => a.startsWith("http")) ?? "http://localhost:3600";
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
const ROOMS = opt("rooms", 3);
const PLAYERS = opt("players", 10);
const POLL_MS = 2_000;
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base) && !args.includes("--allow-remote")) {
  console.error(`Refusing ${base}: run against a local server (or pass --allow-remote for a staging copy).`);
  process.exit(2);
}

const timings = {}; // route → ms[]
let errors = 0;
const errorSamples = [];

async function call(player, method, path, body) {
  const started = performance.now();
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(player.cookie ? { cookie: player.cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const route = `${method} ${path.replace(/[0-9a-f-]{36}/g, ":id")}`;
  (timings[route] ??= []).push(performance.now() - started);
  const cookie = res.headers.get("set-cookie")?.match(/uvu_session=[^;]+/)?.[0];
  if (cookie) player.cookie = cookie;
  const data = await res.json().catch(() => null);
  // A stale advance (409) is normal when phones race; anything else 4xx/5xx counts.
  if (!res.ok && res.status !== 409) {
    errors++;
    if (errorSamples.length < 5) errorSamples.push(`${route} → ${res.status} ${data?.error ?? ""}`);
  }
  return { ok: res.ok, status: res.status, data };
}

async function playRoom(r) {
  const host = { name: `Host${r}` };
  const created = await call(host, "POST", "/api/rooms", { mode: "circle", nickname: host.name });
  if (!created.ok) throw new Error(`create failed: ${created.status} ${created.data?.error}`);
  const { roomId, joinCode } = created.data;
  const players = [host];
  for (let i = 1; i < PLAYERS; i++) {
    const p = { name: `P${r}-${i}` };
    const joined = await call(p, "POST", "/api/rooms/join", { code: joinCode, nickname: p.name });
    if (joined.ok) players.push(p);
  }
  await call(host, "POST", `/api/rooms/${roomId}/start`, {});

  let done = false;
  // Everyone polls, like real phones.
  const pollers = players.map(async (p) => {
    while (!done) {
      const view = (await call(p, "GET", `/api/rooms/${roomId}`)).data;
      const game = view?.game;
      if (game?.phase === "QUESTION_OPEN" && game.question && !game.myAnswer) {
        await call(p, "POST", `/api/rooms/${roomId}/answer`, {
          questionId: game.question.id,
          answer: { skipped: true },
        });
      }
      await new Promise((res) => setTimeout(res, POLL_MS * (0.8 + Math.random() * 0.4)));
    }
  });
  // The host keeps the game moving (as the host's taps and timers would).
  const startedAt = Date.now();
  while (!done && Date.now() - startedAt < 10 * 60_000) {
    const game = (await call(host, "GET", `/api/rooms/${roomId}`)).data?.game;
    if (!game || ["FINISHED", "WRAPPED"].includes(game.phase)) {
      done = Boolean(game);
      if (!game) await new Promise((res) => setTimeout(res, 500));
      continue;
    }
    if (game.phase !== "QUESTION_OPEN" || game.answeredPlayerIds.length >= players.length) {
      await call(host, "POST", `/api/rooms/${roomId}/advance`, { stateVersion: game.stateVersion });
    }
    await new Promise((res) => setTimeout(res, 700));
  }
  done = true;
  await Promise.all(pollers);
  return { players: players.length, seconds: Math.round((Date.now() - startedAt) / 1000) };
}

const pct = (list, p) => list.sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor((p / 100) * list.length))];
const t0 = Date.now();
const results = await Promise.allSettled(Array.from({ length: ROOMS }, (_, r) => playRoom(r)));
const finished = results.filter((r) => r.status === "fulfilled");

console.log(`\n${base}: ${ROOMS} rooms × ${PLAYERS} players, ${Math.round((Date.now() - t0) / 1000)} s`);
console.log(`Games finished: ${finished.length}/${ROOMS}`);
for (const r of results) if (r.status === "rejected") console.log(`  room failed: ${r.reason.message}`);
console.log("\nroute                              n     p50 ms   p95 ms   max ms");
for (const [route, list] of Object.entries(timings).sort()) {
  const row = [
    route.padEnd(32),
    String(list.length).padStart(5),
    ...[50, 95, 100].map((p) => pct(list, p).toFixed(0).padStart(8)),
  ];
  console.log(row.join(" "));
}
console.log(`\nErrors (excluding 409 races): ${errors}`);
for (const e of errorSamples) console.log(`  ${e}`);
process.exit(finished.length === ROOMS && errors === 0 ? 0 : 1);
