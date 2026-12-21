import { writeFile } from "node:fs/promises";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { closeExtraPhones, playToEnd } from "./helpers";

test.skip(process.env.E2E_ANALYTICS !== "1", "Uses the isolated debug build and intercepted Google tag");
test.afterEach(closeExtraPhones);

type Hit = { name: string; params: Record<string, string | number | boolean> };
async function phone(browser: Browser) {
  const context = await browser.newContext();
  const hits: Hit[] = [];
  const scripts: string[] = [];
  await context.route("https://www.googletagmanager.com/**", (route) => {
    scripts.push(route.request().url());
    // Translate the app's actual gtag event commands to observable HTTP requests.
    // This fixture tests the consent boundary and handoff, not Google's implementation.
    return route.fulfill({
      contentType: "application/javascript",
      body: `
      const init = dataLayer.findIndex(([command]) => command === "js");
      const manualViews = dataLayer.slice(0, init).some(([command, params]) =>
        command === "set" && params.send_page_view === false);
      if (!manualViews) throw Error("automatic page views enabled during initialization");
      const bounded = dataLayer.slice(0, init).some(([command, params]) =>
        command === "set" && params.cookie_domain === "none" && params.cookie_expires === 180 * 86400);
      if (!bounded) throw Error("cookie defaults missing before initialization");
      document.cookie = "_ga=mock; Path=/";
      document.cookie = "_ga_TEST=mock; Path=/";
      const receive = ([command,name,params]) => {
        if (command === "event") fetch("/__mock_collect", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,params})});
      };
      dataLayer.forEach(receive);
      dataLayer.push = function(item) { receive(item); return Array.prototype.push.call(this,item); };
    `,
    });
  });
  await context.route("**/__mock_collect", async (route) => {
    hits.push(route.request().postDataJSON());
    await route.fulfill({ status: 204 });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  return { page, hits, scripts, count: (name: string) => hits.filter((hit) => hit.name === name).length };
}
async function allow(page: Page) {
  await page.getByRole("button", { name: "Allow analytics" }).click();
}
async function openSupport(page: Page) {
  const destination = "https://ko-fi.com/xwaterlemon";
  await page.context().route(destination, (route) => route.fulfill({ contentType: "text/html", body: "Ko-fi" }));
  const link = page.getByRole("link", { name: /Support us on Ko-fi/ });
  await expect(link).toHaveAttribute("href", destination);
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect(link).toHaveAttribute("target", "_blank");
  const original = page.url();
  await link.focus();
  await expect(link).toBeFocused();
  const popup = page.context().waitForEvent("page");
  await link.press("Enter");
  const tab = await popup;
  await expect(tab).toHaveURL(destination);
  expect(await tab.evaluate(() => [window.opener === null, document.referrer])).toEqual([true, ""]);
  await tab.close();
  await expect(page).toHaveURL(original);
}

test("optional Ko-fi link respects consent @layout", async ({ browser }) => {
  const { page, hits, scripts, count } = await phone(browser);
  await page.goto("/?private=secret");
  await openSupport(page);
  expect(scripts).toHaveLength(0);
  await allow(page);
  await expect.poll(() => count("page_view")).toBe(1);
  expect(count("support_kofi_click")).toBe(0);
  await openSupport(page);
  await expect.poll(() => count("support_kofi_click")).toBe(1);
  expect(hits.find((h) => h.name === "support_kofi_click")?.params).toMatchObject({
    placement: "home",
    page_location: "https://playusvsus.com/",
  });
  expect(count("purchase")).toBe(0);
  await page.context().close();
});

const campaign =
  "/play/christmas-party?utm_source=facebook&utm_medium=organic_social&utm_campaign=christmas_2026&utm_content=awards_night_20261206";

test("one consented host and two guests produce one completed game and retain campaign credit", async ({ browser }) => {
  test.setTimeout(300_000);
  const host = await phone(browser);
  await host.page.goto(campaign + "&private=email%40example.com#private-fragment");
  expect(host.scripts).toHaveLength(0);
  const ownIds = async () =>
    (await host.page.context().cookies()).filter((c) => c.name === "uvu_visit" || c.name === "uvu_visitor");
  expect(await ownIds()).toHaveLength(0);
  await allow(host.page);
  await expect.poll(async () => (await ownIds()).length).toBe(2);
  await expect.poll(() => host.count("page_view")).toBe(1);
  await host.page.getByRole("link", { name: /Start a game/ }).click();
  await host.page.getByLabel("Your nickname").fill("PrivateHostName");
  await host.page.route("**/api/rooms", (route) => route.fulfill({ status: 429, json: { error: "rate_limited" } }), {
    times: 1,
  });
  const create = host.page.getByRole("button", { name: /Create .* room/ });
  await create.click();
  await expect(host.page.locator("form").getByRole("alert")).toBeVisible();
  expect(host.count("game_created")).toBe(0);
  await create.click();
  await expect(host.page).toHaveURL(/\/room\//);
  const room = host.page.url().split("/room/")[1];
  const code = (await host.page.getByTestId("join-code").innerText()).trim();
  await host.page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await host.page.getByRole("button", { name: /Copy (invite )?link/i }).click();
  await host.page.getByRole("button", { name: "I'd play this" }).first().click();
  const guests = [];
  for (const name of ["PrivateGuestOne", "PrivateGuestTwo"]) {
    const guest = await phone(browser);
    await guest.page.goto("/join/" + code + "?utm_source=invite");
    await allow(guest.page);
    await expect.poll(() => guest.count("invite_opened")).toBe(1);
    await guest.page.reload();
    await guest.page.getByLabel("Your nickname").fill(name);
    await guest.page.getByRole("button", { name: "Join room" }).click();
    await expect(guest.page).toHaveURL(/\/room\//);
    await guest.page.reload();
    const rejoin = await guest.page.request.post("/api/rooms/join", { data: { code, nickname: name } });
    expect(await rejoin.json()).toMatchObject({ alreadyMember: true });
    guests.push(guest);
  }
  await host.page.getByRole("button", { name: "Start game" }).click();
  await expect(host.page.getByText("Round 1 of 3")).toBeVisible();
  await expect(host.page.locator('a[href*="ko-fi.com"]')).toHaveCount(0);
  await playToEnd(host.page, [host.page, ...guests.map((p) => p.page)]);
  await expect.poll(() => host.count("game_completed")).toBe(1);
  for (const p of [host, ...guests]) {
    await p.page.reload();
    await expect(p.page.getByText(/· Wrapped$/)).toBeVisible();
  }
  expect(guests.map((g) => [g.count("game_joined"), g.count("invite_opened"), g.count("game_completed")])).toEqual([
    [1, 1, 0],
    [1, 1, 0],
  ]);
  for (const [name, count] of Object.entries({
    create_game_click: 2,
    game_created: 1,
    game_started: 1,
    game_completed: 1,
    premium_viewed: 1,
    premium_interest: 1,
    share: 1,
    invite_link_copied: 1,
    returning_host: 0,
  }))
    expect(host.count(name), name).toBe(count);
  expect(host.hits.find((h) => h.name === "game_completed")?.params).toMatchObject({
    first_campaign: "christmas_2026",
    session_source: "facebook",
    session_medium: "organic_social",
    session_content: "awards_night_20261206",
    page_location: "https://playusvsus.com/room",
    player_role: "host",
    player_count: 3,
  });
  await openSupport(host.page);
  await expect.poll(() => host.count("support_kofi_click")).toBe(1);
  expect(host.hits.find((h) => h.name === "support_kofi_click")?.params).toMatchObject({
    placement: "quiz_results",
    page_location: "https://playusvsus.com/room",
  });
  await host.page.getByRole("button", { name: /Rematch with this crew/ }).click();
  await expect.poll(() => host.count("play_again")).toBe(1);
  await host.page.context().clearCookies({ name: "uvu_session_src" }); // simulate the 30-minute session expiry
  await host.page.goto("/create?mode=couple&utm_source=tiktok&utm_medium=organic_social");
  await host.page.getByLabel("Your nickname").fill("PrivateHostName");
  await host.page.getByRole("button", { name: /Create Couple room/ }).click();
  await expect.poll(() => host.count("returning_host")).toBe(1);
  expect(host.hits.find((hit) => hit.name === "returning_host")?.params).toMatchObject({
    first_source: "facebook",
    session_source: "tiktok",
  });
  for (const guest of guests)
    expect(guest.hits.find((hit) => hit.name === "game_joined")?.params).toMatchObject({
      session_source: "invite",
      session_medium: "invite",
    });
  const payload = JSON.stringify([host, ...guests].flatMap((p) => p.hits));
  for (const secret of [
    code,
    room,
    "PrivateHostName",
    "PrivateGuest",
    "private-fragment",
    "email@example",
    "begin_checkout",
    "purchase",
  ])
    expect(payload).not.toContain(secret);
  const file = test.info().outputPath("collector-events.json");
  await writeFile(file, JSON.stringify(JSON.parse(payload), null, 2));
  await test.info().attach("collector-events", { path: file, contentType: "application/json" });
});

test("denial, withdrawal, blocked storage and browser signals suppress optional collection", async ({ browser }) => {
  for (const signal of ["globalPrivacyControl", "doNotTrack", "blockedCookies", "decline"]) {
    const p = await phone(browser);
    if (signal === "blockedCookies")
      await p.page.addInitScript(() =>
        Object.defineProperty(document, "cookie", {
          get() {
            return "";
          },
          set() {
            /* cookie writes are ignored */
          },
        }),
      );
    else if (signal !== "decline")
      await p.page.addInitScript(
        (key) => Object.defineProperty(navigator, key, { value: key === "doNotTrack" ? "1" : true }),
        signal,
      );
    await p.page.goto(campaign);
    if (signal === "blockedCookies") await allow(p.page);
    if (signal === "decline") await p.page.getByRole("button", { name: "Decline analytics" }).click();
    await p.page.goto("/privacy");
    await expect(p.page.getByRole("complementary", { name: "Optional analytics" })).toBeVisible();
    expect(p.scripts).toHaveLength(0);
    if (signal === "decline") {
      await allow(p.page);
      await expect.poll(() => p.count("page_view")).toBe(1);
      const googleCookies = async () =>
        (await p.page.context().cookies()).filter((c) => c.name === "_ga" || c.name === "_ga_TEST");
      expect(await googleCookies()).toHaveLength(2);
      await p.page.getByRole("button", { name: "Decline analytics" }).click();
      await expect(p.page.locator('iframe[title="Optional analytics"]')).toHaveCount(0);
      await p.page.goto(campaign);
      expect(p.scripts).toHaveLength(1);
      expect(await googleCookies()).toHaveLength(0);
      expect(
        (await p.page.context().cookies()).some((c) =>
          ["uvu_visitor", "uvu_visit", "uvu_src", "uvu_session_src"].includes(c.name),
        ),
      ).toBe(false);
    }
  }
});

test("a blocked tag leaves host actions usable and a confirmed early end is counted separately", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const host = await phone(browser);
  const guest = await phone(browser);
  await host.page.context().route("https://www.googletagmanager.com/**", (route) => route.abort());
  await host.page.goto("/create?mode=couple");
  await allow(host.page);
  await host.page.getByLabel("Your nickname").fill("TestHost");
  await host.page.getByRole("button", { name: "Create Couple room" }).click();
  const code = (await host.page.getByTestId("join-code").innerText()).trim();
  await guest.page.goto("/join/" + code + "?utm_source=invite");
  await allow(guest.page);
  await guest.page.getByLabel("Your nickname").fill("TestGuest");
  await guest.page.getByRole("button", { name: "Join room" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  await expect(guest.page.getByText("Round 1 of 3")).toBeVisible();
  guest.page.on("dialog", (dialog) => dialog.accept());
  await guest.page.getByRole("button", { name: "Leave game" }).click();
  await expect(host.page.getByText("Everyone else left, so the game ended early.")).toBeVisible();
  await expect.poll(() => guest.count("game_abandoned")).toBe(1);
  await host.page.reload();
  await expect(host.page.getByText("Everyone else left, so the game ended early.")).toBeVisible();
  expect(host.hits).toHaveLength(0);
  expect(guest.count("game_completed")).toBe(0);
});
