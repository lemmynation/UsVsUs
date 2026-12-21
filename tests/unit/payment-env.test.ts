import { describe, expect, it } from "vitest";
import { allowTestCheckout, resolvePaymentEnv } from "@/lib/premium/payment-env";

const dev = { production: false, memoryStore: false };
const prod = { production: true, memoryStore: false };

describe("release payment lock", () => {
  const fixture = { USVSUS_E2E: "1", ROOM_STORE: "memory", PAYMENT_PROVIDER: "fake" };
  it("only permits the isolated test server", () => {
    expect(allowTestCheckout(fixture)).toBe(true);
    expect(allowTestCheckout({})).toBe(false);
    expect(allowTestCheckout({ ...fixture, USVSUS_E2E: undefined })).toBe(false);
    expect(allowTestCheckout({ ...fixture, ROOM_STORE: "supabase" })).toBe(false);
    expect(allowTestCheckout({ ...fixture, PAYMONGO_SECRET_KEY: "configured" })).toBe(false);
    expect(allowTestCheckout({ ...fixture, PAYMENT_PROVIDER: "paymongo" })).toBe(false);
    expect(allowTestCheckout({ ...fixture, PAYMONGO_WEBHOOK_SECRET: "configured" })).toBe(false);
    expect(allowTestCheckout({ ...fixture, VERCEL: "1" })).toBe(false);
  });
  it.each(["production", "preview", "development"])("refuses any hosted fixture in %s", (VERCEL_ENV) => {
    expect(allowTestCheckout({ ...fixture, VERCEL_ENV })).toBe(false);
  });
});

describe("resolvePaymentEnv", () => {
  it("hides premium when nothing is configured", () => {
    expect(resolvePaymentEnv({}, dev)).toEqual({ provider: "none" });
    expect(resolvePaymentEnv({ PAYMONGO_SECRET_KEY: " " }, dev)).toEqual({ provider: "none" });
  });

  it("uses PayMongo test keys in development", () => {
    expect(resolvePaymentEnv({ PAYMONGO_SECRET_KEY: "sk_test_abc", PAYMONGO_WEBHOOK_SECRET: "whsk_1" }, dev)).toEqual({
      provider: "paymongo",
      secretKey: "sk_test_abc",
      webhookSecret: "whsk_1",
      live: false,
      appUrl: null,
    });
  });

  it("refuses a live key outside production (no real charges while developing)", () => {
    expect(() => resolvePaymentEnv({ PAYMONGO_SECRET_KEY: "sk_live_abc" }, dev)).toThrow(/only allowed in production/);
  });

  it("requires APP_URL in production, and trims a trailing slash", () => {
    expect(() => resolvePaymentEnv({ PAYMONGO_SECRET_KEY: "sk_live_abc" }, prod)).toThrow(/APP_URL/);
    expect(
      resolvePaymentEnv({ PAYMONGO_SECRET_KEY: "sk_live_abc", APP_URL: "https://usvsus.app/" }, prod),
    ).toMatchObject({ live: true, appUrl: "https://usvsus.app" });
  });

  it("refuses a test key on the live site, so test payments can't unlock real packs", () => {
    const vars = { PAYMONGO_SECRET_KEY: "sk_test_abc", APP_URL: "https://usvsus.app" };
    expect(() => resolvePaymentEnv({ ...vars, VERCEL_ENV: "production" }, prod)).toThrow(
      /not allowed on the live site/,
    );
    expect(resolvePaymentEnv({ ...vars, VERCEL_ENV: "preview" }, prod)).toMatchObject({ live: false });
  });

  it("rejects something that isn't a PayMongo secret key", () => {
    expect(() => resolvePaymentEnv({ PAYMONGO_SECRET_KEY: "pk_test_public" }, dev)).toThrow(/secret key/);
  });

  it("allows the fake checkout only for development and in-memory tests", () => {
    expect(resolvePaymentEnv({ PAYMENT_PROVIDER: "fake" }, dev)).toEqual({ provider: "fake" });
    expect(resolvePaymentEnv({ PAYMENT_PROVIDER: "fake" }, { production: true, memoryStore: true })).toEqual({
      provider: "fake",
    });
    expect(() => resolvePaymentEnv({ PAYMENT_PROVIDER: "fake" }, prod)).toThrow(/development and tests only/);
  });

  it("explains a half-configured PayMongo", () => {
    expect(() => resolvePaymentEnv({ PAYMENT_PROVIDER: "paymongo" }, dev)).toThrow(/needs PAYMONGO_SECRET_KEY/);
  });
});
