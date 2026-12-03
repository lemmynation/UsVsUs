import { expect, test, type Browser, type Page } from "@playwright/test";
import { closeExtraPhones, lobby } from "./helpers";

test.afterEach(closeExtraPhones);

/** Uses the fake payment provider (PAYMENT_PROVIDER=fake in playwright.config.ts). */
async function newPlayer(browser: Browser): Promise<Page> {
  return (await browser.newContext()).newPage();
}

async function circleLobby(browser: Browser) {
  const host = await newPlayer(browser);
  await host.goto("/create?mode=circle");
  await host.getByLabel("Your nickname").fill("Lem");
  await host.getByRole("button", { name: "Create Circle room" }).click();
  await expect(host).toHaveURL(/\/room\//);
  const code = (await host.getByTestId("join-code").textContent())!.trim();
  const guests: Page[] = [];
  for (const name of ["Ana", "Ben"]) {
    const g = await newPlayer(browser);
    await g.goto(`/join/${code}`);
    await g.getByLabel("Your nickname").fill(name);
    await g.getByRole("button", { name: "Join room" }).click();
    await expect(g).toHaveURL(/\/room\//);
    guests.push(g);
  }
  return { host, guests, roomId: host.url().split("/room/")[1] };
}

test("host unlocks Chaos Night for the whole room and plays it", async ({ browser }) => {
  const { host, guests } = await circleLobby(browser);
  await expect(host.getByText("Choose your game")).toBeVisible();
  await expect(guests[0].getByText("Choose your game")).toHaveCount(0); // host decides

  await host.getByRole("button", { name: "Unlock Chaos Night for ₱99" }).click();
  await expect(host).toHaveURL(/\/dev\/fake-checkout\//, { timeout: 20_000 }); // first visit compiles in dev
  await expect(host.getByText("Test checkout — no real money moves.")).toBeVisible();
  await host.getByRole("button", { name: "Pay ₱99 (test)" }).click();

  await expect(host.getByText("🎉 Unlocked for everyone in this room!")).toBeVisible();
  await expect(host).toHaveURL(/\/room\/[0-9a-f-]+$/); // ?checkout=success cleaned up
  for (const g of guests) await expect(g.getByText(/Chaos Night unlocked for this room/)).toBeVisible();

  // The new pack is picked automatically.
  await expect(host.getByRole("radio", { name: /Chaos Night/ })).toHaveAttribute("aria-checked", "true");
  await host.getByRole("button", { name: "Start Chaos Night" }).click();
  for (const p of [host, ...guests]) {
    await expect(p.getByText("🌪️ Chaos Night")).toBeVisible();
    await expect(p.getByText("Round 1 of 4")).toBeVisible();
  }
});

test("cancelling checkout leaves the pack locked and says no charge", async ({ browser }) => {
  const { host } = await circleLobby(browser);
  await host.getByRole("button", { name: "Unlock Chaos Night for ₱99" }).click();
  await host.getByRole("button", { name: "Cancel" }).click();
  await expect(host.getByText("Payment cancelled — you weren't charged.")).toBeVisible();
  await expect(host.getByRole("button", { name: "Unlock Chaos Night for ₱99" })).toBeVisible();
  await expect(host.getByRole("radio", { name: /Free game/ })).toHaveAttribute("aria-checked", "true");
});

test("the server refuses guests' checkouts, locked packs and forged webhooks", async ({ browser }) => {
  const { guests, roomId, host } = await circleLobby(browser);
  const asGuest = await guests[0].request.post(`/api/rooms/${roomId}/checkout`, { data: { packSlug: "chaos-night" } });
  expect(asGuest.status()).toBe(403);
  const lockedStart = await host.request.post(`/api/rooms/${roomId}/start`, { data: { packSlug: "chaos-night" } });
  expect(await lockedStart.json()).toMatchObject({ error: "pack_locked" });
  const forged = await host.request.post("/api/payments/webhook", {
    data: { eventId: "evt_forged", checkoutId: "anything" },
  });
  expect(forged.status()).toBe(401);
});

test("Date Night Deep Dive: bought once, it's still unlocked in the couple's next room", async ({ browser }) => {
  const host = await (await browser.newContext()).newPage();
  const ana = await (await browser.newContext()).newPage();
  const coupleRoom = async () => {
    await host.goto("/create?mode=couple");
    await host.getByLabel("Your nickname").fill("Lem");
    await host.getByRole("button", { name: "Create Couple room" }).click();
    await expect(host).toHaveURL(/\/room\//);
    const code = (await host.getByTestId("join-code").textContent())!.trim();
    await ana.goto(`/join/${code}`);
    await ana.getByLabel("Your nickname").fill("Ana");
    await ana.getByRole("button", { name: "Join room" }).click();
    await expect(ana).toHaveURL(/\/room\//);
  };

  await coupleRoom();
  // Not bought yet: a card with an Unlock button, not something you can pick.
  await expect(host.getByText("💞 Date Night Deep Dive")).toBeVisible();
  await expect(host.getByRole("radio", { name: /Date Night Deep Dive/ })).toHaveCount(0);
  await host.getByRole("button", { name: "Unlock Date Night Deep Dive for ₱99" }).click();
  await expect(host).toHaveURL(/\/dev\/fake-checkout\//, { timeout: 20_000 });
  await host.getByRole("button", { name: "Pay ₱99 (test)" }).click();
  await expect(host.getByText("🎉 Unlocked for everyone in this room!")).toBeVisible();

  // A week later: a brand-new room from the same phone. No checkout, already theirs.
  await coupleRoom();
  await expect(host.getByRole("radio", { name: /Date Night Deep Dive/ })).toBeVisible();
  await expect(host.getByRole("button", { name: "Unlock Date Night Deep Dive for ₱99" })).toHaveCount(0);
  await host.getByRole("radio", { name: /Date Night Deep Dive/ }).click();
  await host.getByRole("button", { name: "Start Date Night Deep Dive" }).click();
  for (const p of [host, ana]) await expect(p.getByText("Round 1 of 4")).toBeVisible();
});

test("a bought pack restores on a new phone with its code, and nobody else sees the code", async ({ browser }) => {
  const { host, guests } = await circleLobby(browser);
  await host.getByRole("button", { name: "Unlock Chaos Night for ₱99" }).click();
  await host.getByRole("button", { name: "Pay ₱99 (test)" }).click();
  await expect(host.getByText("🎉 Unlocked for everyone in this room!")).toBeVisible();

  await host.goto("/packs");
  await expect(host.getByText("🌪️ Chaos Night")).toBeVisible();
  const code = (await host.locator("code").textContent())!.trim();
  expect(code).toMatch(/^[0-9a-f-]{36}$/);

  // A guest in the same room owns nothing and never gets the code.
  await guests[0].goto("/packs");
  await expect(guests[0].getByText("No packs on this phone yet.")).toBeVisible();
  expect(await guests[0].content()).not.toContain(code);

  // New phone: wrong code first, then the real one (pasted in capitals with spaces).
  const phone = await newPlayer(browser);
  await phone.goto("/packs");
  await phone.getByLabel("Restore code").fill("not-a-code");
  await phone.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(phone.getByText(/didn.t match a purchase/)).toBeVisible();
  await phone.getByLabel("Restore code").fill(`  ${code.toUpperCase()} `);
  await phone.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(phone.getByText("Restored! It unlocks in every room you host.")).toBeVisible();
  await expect(phone.getByText("🌪️ Chaos Night")).toBeVisible();

  // It unlocks in a room the new phone hosts.
  await phone.goto("/create?mode=circle");
  await phone.getByLabel("Your nickname").fill("Mia");
  await phone.getByRole("button", { name: "Create Circle room" }).click();
  await expect(phone.getByRole("radio", { name: /Chaos Night/ })).toBeVisible();
});

test("New Year, New Us: a Friends room unlocks it and plays the pack's own questions", async ({ browser }) => {
  const { host, guests, roomId } = await lobby(browser, "Friends", ["Ana"]);
  await host.getByRole("button", { name: "Unlock New Year, New Us for ₱99" }).click();
  await expect(host).toHaveURL(/\/dev\/fake-checkout\//, { timeout: 20_000 });
  await host.getByRole("button", { name: "Pay ₱99 (test)" }).click();
  await expect(host.getByText("🎉 Unlocked for everyone in this room!")).toBeVisible();
  await expect(host.getByRole("radio", { name: /New Year, New Us/ })).toHaveAttribute("aria-checked", "true");
  await host.getByRole("button", { name: "Start New Year, New Us" }).click();
  for (const p of [host, ...guests]) await expect(p.getByText("Round 1 of 4")).toBeVisible();
  await host.getByRole("button", { name: "Start round" }).click();
  await expect(host.getByRole("group", { name: "Answers" })).toBeVisible();
  const view = await (await host.request.get(`/api/rooms/${roomId}`)).json();
  expect(view.game.packSlug).toBe("new-year");
  expect(view.game.question.id).toMatch(/^ny-/);
});
