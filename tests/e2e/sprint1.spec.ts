import { expect, test, type Browser } from "@playwright/test";
import { E2E_ADMIN_TOKEN } from "./env";
import {
  closeExtraPhones,
  expectAccessible,
  expectPhoneFriendly,
  lobby,
  newPlayer,
  options,
  playToEnd,
  startGame,
} from "./helpers";

// Sprint 1 (commercial revival): home → Mind Match in one tap, remembered nickname, the
// lobby's invite and pinned Start, rounds that start themselves, Wrapped with Rematch above
// the fold, tagged links, and the acquisition/retention dashboard. In-memory rooms (no Supabase).
test.afterEach(closeExtraPhones);

test("Start a game goes straight to Mind Match's Who's playing, and says no app is needed", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("No app to install")).toBeVisible();
  await page.getByRole("link", { name: /Start a game/ }).click();
  await expect(page).toHaveURL(/\/create\?game=quiz$/);
  await expect(page.getByRole("heading", { name: "Who's playing?" })).toBeVisible();
});

test("the nickname is remembered on this phone for the next room, and can still be changed", async ({ page }) => {
  await page.goto("/create?game=quiz&mode=couple");
  await page.getByLabel("Your nickname").fill("Lem");
  await page.getByRole("button", { name: "Create Couple room" }).click();
  await expect(page).toHaveURL(/\/room\//);

  await page.goto("/create?game=quiz&mode=circle");
  await expect(page.getByLabel("Your nickname")).toHaveValue("Lem");
  await page.getByLabel("Your nickname").fill("Lemuel");
  await expect(page.getByRole("button", { name: "Create Circle room" })).toBeEnabled();
});

test("the invite link is tagged; a full room shrinks the invite and Start stays on screen", async ({ browser }) => {
  const host = await newPlayer(browser);
  await host.addInitScript(() => {
    const w = window as unknown as { __shared?: ShareData };
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => {
        w.__shared = data;
      },
    });
  });
  await host.goto("/create?mode=couple");
  await host.getByLabel("Your nickname").fill("Lem");
  await host.getByRole("button", { name: "Create Couple room" }).click();
  await expect(host).toHaveURL(/\/room\//);
  await expect(host.getByText("No app needed")).toBeVisible();

  await host.getByRole("button", { name: "Share invite" }).click();
  const shared = await host.evaluate(() => (window as unknown as { __shared?: ShareData }).__shared);
  expect(shared?.url).toMatch(/\/join\/[A-Z0-9]{6}\?utm_source=invite$/);
  expect(shared?.text).toContain("no app needed");

  const code = (await host.getByTestId("join-code").textContent())!.trim();
  const guest = await newPlayer(browser);
  await guest.goto(`/join/${code}?utm_source=invite`);
  await guest.getByLabel("Your nickname").fill("Ana");
  await guest.getByRole("button", { name: "Join room" }).click();

  await expect(host.getByText(/^Everyone's in/)).toBeVisible();
  await expect(host.getByRole("button", { name: "Share invite" })).toHaveCount(0);
  // Pinned: the Start button is inside the phone's screen without scrolling.
  await expect(host.getByRole("button", { name: "Start game" })).toBeInViewport();
  await expectPhoneFriendly(host);
  await expectAccessible(host);
});

test("a round starts by itself after its intro, with a visible countdown", async ({ browser }) => {
  const { host, guests } = await startGame(browser, "Couple", ["Ana"]);
  await expect(guests[0].getByRole("timer")).toBeVisible();
  await expect(guests[0].getByText(/Starting in \d/)).toBeVisible();
  // Nobody taps "Start round": the first question shows up on its own.
  await expect(options(host).first()).toBeVisible({ timeout: 15_000 });
  await expect(options(guests[0]).first()).toBeVisible();
});

test("Wrapped leads with the verdict, keeps Rematch above the fold and shares a tagged dare", async ({ browser }) => {
  test.setTimeout(180_000); // a whole game
  const { host, guests } = await startGame(browser, "Couple", ["Ana"]);
  await playToEnd(host, [host, ...guests]);
  await host.evaluate(() => window.scrollTo(0, 0));
  await expect(host.getByRole("heading", { name: /knows|know|tie/ })).toBeVisible();
  await expect(host.getByRole("heading", { name: /win/i })).toHaveCount(0);
  await expect(host.getByRole("button", { name: /Rematch with this crew/ })).toBeInViewport();

  // This browser has no share sheet, so the dare is copied: the challenge line plus a tagged link.
  await host.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await host.getByRole("button", { name: "Dare your friends" }).click();
  await expect(host.getByRole("button", { name: "Link copied!" })).toBeVisible();
  const copied = await host.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(/\/100 on Us vs\. Us\. .+ https?:\/\/\S+\/\?utm_source=wrapped&utm_medium=dare$/);
  await expectPhoneFriendly(host);
});

test("sound is off by default, and turning it on sticks after a refresh", async ({ browser }) => {
  const { host } = await startGame(browser, "Couple", ["Ana"]);
  const sound = host.getByRole("button", { name: "Sound" });
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await host.reload();
  await expect(host.getByRole("button", { name: "Sound" })).toHaveAttribute("aria-pressed", "true");
});

// Source breakdowns require at least five distinct consenting browsers.
async function fourMoreVisits(browser: Browser, url: string, event: string) {
  for (let i = 0; i < 4; i++) {
    const p = await newPlayer(browser);
    await p.goto(url);
    const delivered = p.waitForResponse(
      (r) => r.url().endsWith("/api/events") && r.request().postDataJSON().name === event,
    );
    await p.getByRole("button", { name: "Allow analytics" }).click();
    expect((await delivered).status()).toBe(204);
    await p.context().close();
  }
}

test("the dashboard credits visits, rooms and joins to where people came from", async ({ browser, page }) => {
  test.setTimeout(60_000);
  const source = "influencer";
  // A visit tagged with a campaign; this phone then creates a room (credited to the same source).
  const host = await newPlayer(browser);
  await host.goto(`/?utm_source=${source}&utm_campaign=christmas_2026`);
  await host.getByRole("button", { name: "Allow analytics" }).click();
  await expect(host.getByRole("link", { name: /Start a game/ })).toBeVisible();
  await expect
    .poll(() =>
      host
        .context()
        .cookies()
        .then((cs) => cs.find((c) => c.name === "uvu_src")?.value ?? ""),
    )
    .toContain(source);
  await host.goto("/create?mode=couple");
  await host.getByLabel("Your nickname").fill("Lem");
  await host.getByRole("button", { name: "Create Couple room" }).click();
  await expect(host).toHaveURL(/\/room\//);

  await page.goto("/admin/metrics");
  await page.getByLabel("Admin token").fill(E2E_ADMIN_TOKEN);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Growth and retention" })).toBeVisible();
  const row = page.getByRole("row").filter({ hasText: source });
  await expect(row).toHaveCount(0);
  await fourMoreVisits(browser, "/?utm_source=" + source, "landing_view");
  await page.reload();
  await expect(row).toBeVisible();
  await expect(row.getByRole("cell")).toHaveText([source, "5", "5", "<5", "0", "0", "0"]);
  for (const label of [
    "Visit → room",
    "Invite conversion",
    "Day 1",
    "Day 7",
    "Day 30",
    "Pack interest",
    "Price interest",
  ]) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }
  await expectAccessible(page);
});

test("joining from an invite link is credited to the invite", async ({ browser, page }) => {
  const { code } = await lobby(browser, "Circle", ["Ana"]);
  const guest = await newPlayer(browser);
  await guest.goto(`/join/${code}?utm_source=invite`);
  await guest.getByRole("button", { name: "Allow analytics" }).click();
  await guest.getByLabel("Your nickname").fill("Ben");
  await guest.getByRole("button", { name: "Join room" }).click();
  await expect(guest).toHaveURL(/\/room\//);

  await page.goto("/admin/metrics");
  await page.getByLabel("Admin token").fill(E2E_ADMIN_TOKEN);
  await page.getByRole("button", { name: "Log in" }).click();
  test.setTimeout(60_000);
  await fourMoreVisits(browser, "/join/" + code + "?utm_source=invite", "invite_opened");
  await page.reload();
  const invite = page.getByRole("row").filter({ has: page.getByRole("cell", { name: "invite", exact: true }) });
  await expect(invite).toBeVisible();
  await expect(invite.getByRole("cell").nth(4)).toHaveText("<5");
});
