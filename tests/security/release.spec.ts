import { expect, test } from "@playwright/test";
import { LIMITS } from "@/lib/rate-limit";

test("a single network has one restore budget across new sessions", async ({ playwright, baseURL }) => {
  const code = crypto.randomUUID();
  for (let i = 0; i <= LIMITS.restorePack.max; i++) {
    const fresh = await playwright.request.newContext({ baseURL });
    try {
      const response = await fresh.post("/api/packs/restore", { data: { code } });
      expect(response.status()).toBe(i < LIMITS.restorePack.max ? 404 : 429);
      expect(await response.text()).not.toContain(code);
      expect(response.headers()["cache-control"]).toContain("no-store");
    } finally {
      await fresh.dispose();
    }
  }
});

test("the release refuses checkout, confirmation, callbacks and local-only controls", async ({ request }) => {
  const created = await request.post("/api/rooms", { data: { mode: "couple", nickname: "Host" } });
  expect(created.status()).toBe(201);
  const { roomId } = await created.json();
  const room = "/api/rooms/" + roomId;
  const snapshot = await request.get(room);
  expect(snapshot.status()).toBe(200);
  const state = await snapshot.json();
  expect(state.premium.enabled).toBe(false);
  expect(state.premium.packs).toEqual([]);
  for (const path of [room + "/checkout", room + "/payments/confirm"]) {
    const response = await request.post(path, { data: {} });
    expect(response.status()).toBe(404);
    expect(await response.json()).toMatchObject({ error: "premium_disabled" });
  }
  expect((await request.post("/api/payments/webhook")).status()).toBe(401);
  expect((await request.post("/api/dev/fake-checkout/disabled")).status()).toBe(404);
  expect((await request.post("/api/admin/login")).status()).toBe(404);
  expect((await request.get("/api/admin/cleanup")).status()).toBe(401);
  expect(await (await request.get("/api/packs/mine")).json()).toEqual({ packs: [] });
});
