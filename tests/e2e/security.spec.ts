import { expect, test } from "@playwright/test";

test("private APIs are same-origin, uncached and method restricted", async ({ request }) => {
  const home = (await request.get("/")).headers();
  expect(home["x-content-type-options"]).toBe("nosniff");
  expect(home["x-frame-options"]).toBe("DENY");
  expect(home["content-security-policy"]).toContain("frame-ancestors 'none'");
  if (process.env.CI) {
    expect(home["content-security-policy"]).toContain("script-src-attr 'none'");
    expect(home["content-security-policy"]).not.toContain("unsafe-eval");
  }
  const frame = (await request.get("/analytics-frame.html")).headers();
  expect(frame["content-security-policy"]).toContain("frame-ancestors 'self'");
  expect(frame["referrer-policy"]).toBe("no-referrer");
  const mine = await request.get("/api/packs/mine");
  expect(mine.headers()["cache-control"]).toContain("no-store");
  expect(mine.headers()["cross-origin-resource-policy"]).toBe("same-origin");
  expect(mine.headers()["access-control-allow-origin"]).toBeUndefined();
  expect(await mine.json()).toEqual({ packs: [] });
  expect((await request.get("/api/packs/restore")).status()).toBe(405);
  const blocked = await request.post("/api/rooms", {
    headers: { origin: "https://example.org" },
    data: { mode: "couple", nickname: "Test" },
  });
  expect(blocked.status()).toBe(403);
  expect(blocked.headers()["set-cookie"]).toBeUndefined();
});

test("invalid envelopes are rejected before room or analytics writes", async ({ request }) => {
  expect((await request.post("/api/rooms", { data: "not json" })).status()).toBe(400);
  const large = await request.post("/api/rooms", { data: { nickname: "A".repeat(17 * 1024) } });
  expect(large.status()).toBe(413);
  expect(large.headers()["set-cookie"]).toBeUndefined();
  expect(
    (
      await request.post("/api/events", {
        data: { name: "connection_restored", properties: { seconds: 3, unexpected: "extra" } },
      })
    ).status(),
  ).toBe(400);
  const restore = await request.post("/api/packs/restore", { data: { code: "not a code" } });
  expect(restore.status()).toBe(404);
  expect(restore.headers()["set-cookie"]).toBeUndefined();
  expect(await restore.json()).toMatchObject({ error: "restore_not_found" });
});

test("desktop shows player text literally and does not trust local pack flags", async ({ page }) => {
  const violations: string[] = [];
  await page.exposeFunction("reportPolicyViolation", (directive: string) => violations.push(directive));
  await page.addInitScript(() => {
    const report = (window as Window & { reportPolicyViolation?: (directive: string) => void }).reportPolicyViolation;
    document.addEventListener("securitypolicyviolation", (event) => report?.(event.effectiveDirective));
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/create?mode=couple");
  await page.evaluate(() => localStorage.setItem("premium", "true"));
  await page.getByLabel("Your nickname").fill("<em>Player</em>");
  await page.getByRole("button", { name: "Create Couple room" }).click();
  await expect(page).toHaveURL(/\/room\//);
  const roster = page.getByRole("region", { name: /Players/ });
  await expect(roster).toContainText("<em>Player</em>");
  await expect(roster.locator("em")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const mine = await page.request.get("/api/packs/mine");
  expect(await mine.json()).toEqual({ packs: [] });
  const session = (await page.context().cookies()).find((c) => c.name === "uvu_session");
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe("Lax");
  if (process.env.CI) expect(session?.secure).toBe(true);
  const view = await page.request.get("/api/rooms/" + page.url().split("/room/")[1]);
  expect(view.status()).toBe(200);
  expect(violations).toEqual([]);
  expect(await view.text()).not.toMatch(/sessionTokenHash|paymentId|checkoutId|restoreCode/i);
});

test("support, refunds and pack information describe the free release", async ({ page }) => {
  await page.goto("/terms");
  await page.getByRole("link", { name: "Support", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Support");
  await page.getByRole("link", { name: "refunds and payment questions" }).click();
  await expect(page.getByText(/We do not accept payments/)).toBeVisible();
  await page.goto("/premium");
  await expect(page.getByText(/not for sale/)).toBeVisible();
  await page.getByRole("link", { name: "My packs" }).click();
  await expect(page.getByLabel("Restore code")).toBeVisible();
});
