import { expect, test } from "@playwright/test";
import { answerFirst, closeExtraPhones, lobby, options, startGame } from "./helpers";

test.afterEach(closeExtraPhones);

/** Design doc §16 resilience: a dropped phone shows it, keeps its place and catches up. */

test("a phone that loses signal mid-question shows Reconnecting, then catches up", async ({ browser }) => {
  const { host, guests } = await startGame(browser, "Couple", ["Ana"]);
  const [guest] = guests;
  await host.getByRole("button", { name: "Start round" }).click();
  await expect(options(guest).first()).toBeVisible();

  await guest.context().setOffline(true);
  await expect(guest.getByText("Reconnecting… your answers are safe.")).toBeVisible();

  // The game moves on without them: the host answers while the guest is offline.
  await options(host).first().click();
  await expect(host.getByText(/Locked in!/)).toBeVisible();

  await guest.context().setOffline(false);
  await expect(guest.getByText("Reconnecting… your answers are safe.")).toBeHidden();
  await expect(guest.getByText("1 of 2 answered")).toBeVisible(); // caught up without a reload

  // And they can still play.
  await options(guest).first().click();
  await expect(guest.getByRole("list", { name: /^(Answers|Votes)$/ })).toBeVisible();
});

test("a removed player sees why, and can't keep reading the room", async ({ browser }) => {
  const { host, guests, roomId } = await lobby(browser, "Circle", ["Ana", "Ben"]);
  const [ana] = guests;

  host.on("dialog", (dialog) => void dialog.accept());
  await host.getByRole("button", { name: "Remove Ana" }).click();

  await expect(ana.getByRole("heading", { name: "You were removed" })).toBeVisible();
  const res = await ana.request.get(`/api/rooms/${roomId}`);
  expect(res.status()).toBe(403);

  // Reloading doesn't sneak back in.
  await ana.reload();
  await expect(ana.getByRole("heading", { name: "You were removed" })).toBeVisible();
});

test("a host recovers from a 503 and can advance a short-screen Circle reveal", async ({ browser }) => {
  test.setTimeout(60_000);
  const { host, guests, roomId } = await startGame(browser, "Circle", ["Ana", "Ben"]);
  await host.setViewportSize({ width: 360, height: 600 });
  await host.getByRole("button", { name: "Start round" }).click();
  await expect(options(host).first()).toBeVisible();
  const poll = "**/api/rooms/" + roomId;
  await host.route(poll, (route) => route.fulfill({ status: 503, body: "Unavailable" }));
  const banner = host.getByText("Reconnecting… your answers are safe.");
  await expect(banner).toBeVisible();
  await expect(options(host).first()).toBeVisible();
  await host.unroute(poll);
  await expect(banner).toBeHidden();
  await Promise.all([host, ...guests].map(answerFirst));
  const next = host.getByRole("button", { name: "Next question" });
  await expect(next).toBeInViewport({ ratio: 0.99 });
  await expect(guests[0].getByRole("button", { name: "Next question" })).toHaveCount(0);
  await next.click();
  for (const page of [host, ...guests]) await expect(options(page).first()).toBeVisible();
});
