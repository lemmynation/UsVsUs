// Captures every major screen of a 2-phone Couple game (plus a 3-phone Circle game) for
// before/after comparisons. Local dev only: point it at a dev server with in-memory rooms.
//
//   node scripts/screenshots.mjs http://localhost:3300 docs/sprint-1/screenshots/after
//
// One shot per screen kind (first time it appears), on an iPhone-14-sized phone, plus the
// home page and lobby at desktop width. The share card is saved as the server renders it.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, devices } from "@playwright/test";

const [base = "http://localhost:3300", out = "screenshots"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const phone = { ...devices["iPhone 14"], reducedMotion: "no-preference" };
const taken = new Set();

async function shot(page, name, { full = false } = {}) {
  if (taken.has(name)) return;
  taken.add(name);
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: full });
  console.log("📸", name);
}

/** Waits for the page to hydrate before typing (typing earlier trips Next's dev error overlay). */
async function ready(page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(400);
}

async function newPhone(options = phone) {
  const ctx = await browser.newContext(options);
  return { ctx, page: await ctx.newPage() };
}

async function roomView(page, roomId) {
  // Fetched from inside the page, exactly as the app does (same cookies, no caching).
  return page
    .evaluate((url) => fetch(url, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)), `/api/rooms/${roomId}`)
    .catch(() => null);
}

/** One move for a phone: the host's next-step button, else an answer, else nothing. */
async function move(page, isHost) {
  const main = page.locator("main");
  if (isHost) {
    const next = main.getByRole("button", {
      name: /^(Next question|Start round|Next round|See|Show|Finish|Continue|Reveal)/i,
    });
    if (
      await next
        .first()
        .isVisible()
        .catch(() => false)
    )
      return next
        .first()
        .click()
        .catch(() => {});
  }
  if (
    await page
      .getByText(/Locked in/i)
      .isVisible()
      .catch(() => false)
  )
    return;
  const options = main.locator("button:not([disabled])").filter({
    hasNotText:
      /Skip|Leave|Remove|Rematch|Save image|Share|New room|Copy|Loved it|Liked it|okay|Not for us|Send|I'd play|I'd pay/i,
  });
  const candidates = await options.all();
  for (const b of candidates) {
    const label = (await b.getAttribute("aria-label")) ?? "";
    // Next keeps visited pages alive but hidden: only press what's on screen.
    if (/React|^Sound$/i.test(label) || !(await b.isVisible().catch(() => false))) continue;
    return b.click().catch(() => {});
  }
}

async function playToWrapped(players, roomId, prefix) {
  const [host] = players;
  const deadline = Date.now() + (Number(process.env.SHOTS_MINUTES) || 6) * 60_000;
  let last = "";
  while (Date.now() < deadline) {
    const view = await roomView(host.page, roomId);
    const g = view?.game;
    if (g) {
      const where = `${g.phase} r${g.roundIndex} q${g.questionIndex}`;
      if (where !== last && process.env.SHOTS_DEBUG) console.log("  ·", where);
      last = where;
      const kind =
        g.phase === "QUESTION_OPEN"
          ? `question-${g.gameType}`
          : g.phase === "REVEAL"
            ? `reveal-${g.gameType}`
            : g.phase.toLowerCase();
      if (!taken.has(`${prefix}-${kind}`)) {
        await host.page.waitForTimeout(g.phase === "REVEAL" ? 2600 : 900); // let the drumroll / intro play
        await shot(host.page, `${prefix}-${kind}`);
      }
      if (g.phase === "FINISHED") return;
    }
    for (const [i, p] of players.entries()) await move(p.page, i === 0);
    await host.page.waitForTimeout(500);
  }
  for (const [i, p] of players.entries()) {
    await p.page.screenshot({ path: join(out, `stuck-${prefix}-${i}.png`) });
    const buttons = await p.page.$$eval("button", (bs) =>
      bs.map(
        (b) =>
          `${b.closest("main") ? "main" : "OUT"}|${b.disabled ? "disabled" : "on"}|${(b.getAttribute("aria-label") ?? b.innerText).trim().slice(0, 30)}`,
      ),
    );
    console.log(`phone ${i}:`, buttons.join(" ; "));
  }
  throw new Error("game didn't finish in time (see stuck-*.png)");
}

// ---- Home, create, lobby (Couple) ----
const host = await newPhone();
await host.page.goto(base);
await host.page.waitForTimeout(2500);
await shot(host.page, "01-home");
await shot(host.page, "01-home-full", { full: true });

await host.page.goto(`${base}/create?game=quiz`);
await shot(host.page, "02-who-is-playing");
await host.page.goto(`${base}/create?game=quiz&mode=couple`);
await ready(host.page);
await shot(host.page, "03-create-room");
await host.page
  .getByLabel(/nickname/i)
  .last()
  .fill("Lem");
await host.page.getByRole("button", { name: /create/i }).click();
await host.page.waitForURL(/\/room\//);
const roomId = host.page.url().split("/room/")[1].split(/[?#]/)[0];
await host.page.waitForTimeout(1500);
await shot(host.page, "04-lobby-empty");
const code = (await roomView(host.page, roomId)).room.joinCode;

const guest = await newPhone();
await guest.page.goto(`${base}/join/${code}?utm_source=invite`);
await ready(guest.page);
await shot(guest.page, "05-invite");
await guest.page
  .getByLabel(/nickname/i)
  .last()
  .fill("Ana");
await guest.page.getByRole("button", { name: /join/i }).click();
await guest.page.waitForURL(/\/room\//);
await host.page.waitForTimeout(2500);
await shot(host.page, "06-lobby-ready");
await shot(host.page, "06-lobby-ready-full", { full: true });
await shot(guest.page, "07-lobby-guest");

await host.page
  .getByRole("button", { name: /^Start/ })
  .last()
  .click();
await playToWrapped([host, guest], roomId, "couple");
await host.page.waitForTimeout(3000);
await shot(host.page, "20-wrapped");
await shot(host.page, "20-wrapped-full", { full: true });
await shot(guest.page, "21-wrapped-guest");
const card = await host.page.evaluate(async (url) => {
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) return null;
  const bytes = new Uint8Array(await r.arrayBuffer());
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}, `/api/rooms/${roomId}/wrapped/image`);
if (card) writeFileSync(join(out, "22-share-card.png"), Buffer.from(card, "base64"));
else console.log("share card: not available");

await host.page
  .getByRole("button", { name: /rematch/i })
  .first()
  .click();
await host.page.waitForTimeout(2500);
await shot(host.page, "23-rematch-lobby-full", { full: true });
// Full-page shots draw the pinned Start bar mid-page; this one is what the phone actually shows.
await host.page.mouse.wheel(0, 600);
await host.page.waitForTimeout(600);
await shot(host.page, "24-rematch-lobby-scrolled");

// ---- Circle (3 phones): badges instead of points ----
const c = [await newPhone(), await newPhone(), await newPhone()];
await c[0].page.goto(`${base}/create?game=quiz&mode=circle`);
await ready(c[0].page);
await c[0].page
  .getByLabel(/nickname/i)
  .last()
  .fill("Mia");
await c[0].page.getByRole("button", { name: /create/i }).click();
await c[0].page.waitForURL(/\/room\//);
const circleId = c[0].page.url().split("/room/")[1].split(/[?#]/)[0];
const circleCode = (await roomView(c[0].page, circleId)).room.joinCode;
for (const [i, name] of ["Ben", "Cy"].entries()) {
  const p = c[i + 1].page;
  await p.goto(`${base}/join/${circleCode}`);
  await ready(p);
  await p
    .getByLabel(/nickname/i)
    .last()
    .fill(name);
  await p.getByRole("button", { name: /join/i }).click();
  await p.waitForURL(/\/room\//);
}
await c[0].page.waitForTimeout(2000);
await c[0].page
  .getByRole("button", { name: /^Start/ })
  .last()
  .click();
await playToWrapped(c, circleId, "circle");
await c[0].page.waitForTimeout(3000);
await shot(c[0].page, "30-circle-wrapped-full", { full: true });

// ---- Desktop ----
const desk = await newPhone({ viewport: { width: 1280, height: 800 } });
await desk.page.goto(base);
await desk.page.waitForTimeout(2000);
await shot(desk.page, "40-desktop-home");
await desk.page.goto(`${base}/room/${roomId}`);
await shot(desk.page, "41-desktop-not-a-member");

await browser.close();
console.log(`done: ${taken.size} screenshots in ${out}`);
