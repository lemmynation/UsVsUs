import { expect, it, vi } from "vitest";
import { clearGoogleCookies, clearMeasurement } from "@/lib/analytics/preferences";
import { clientProperties } from "@/lib/analytics/client-properties";
import { sanitizeDigest, sanitizeErrorText, sanitizePath } from "@/lib/analytics/sanitize";

it("retains approved attribution and rejects extra data even on essential events", () => {
  const fields = { source: "invite", medium: "share" };
  expect(clientProperties("landing_view", fields)).toEqual(fields);
  expect(clientProperties("invite_opened", { ...fields, source: "private" })).toBeNull();
  expect(clientProperties("teams_view", undefined)).toEqual({});
  expect(clientProperties("connection_restored", { seconds: 12 })).toEqual({ seconds: 12 });
  expect(clientProperties("connection_restored", { seconds: 12, nickname: "Player" })).toBeNull();
  expect(clientProperties("premium_interest", { pack: "chaos-night" })).toEqual({ pack: "chaos-night" });
  expect(clientProperties("premium_pack_viewed", { packs: "chaos-night,unknown" })).toBeNull();
  expect(clientProperties("wrapped_shared", { method: "dare", share_method: "native" })).toBeTruthy();
});
it("keeps identifiers and arbitrary digests out of error metadata", () => {
  expect(sanitizeErrorText("Error at /join/ABC234?ref=link")).toBe("Error at /join/:code");
  expect(sanitizePath("/join/ABC234?utm=x")).toBe("/join/:code");
  expect(sanitizePath("/room/unknown")).toBe("/room/:id");
  expect(sanitizePath("/private/unexpected")).toBe("/other");
  expect(sanitizeDigest("12345678")).toBe("12345678");
  expect(sanitizeDigest("private")).toBeNull();
});

it("expires host and domain analytics cookies without touching game or preference cookies", () => {
  const writes: string[] = [];
  vi.stubGlobal("location", new URL("https://playusvsus.com/privacy"));
  vi.stubGlobal("sessionStorage", {});
  vi.stubGlobal("document", {
    get cookie() {
      return "uvu_measure=decline; _ga=mock; _ga_TEST=mock; uvu_session=mock; _garden=mock";
    },
    set cookie(value: string) {
      writes.push(value);
    },
  });
  try {
    clearGoogleCookies("legacy");
    expect(writes).toHaveLength(2);
    expect(writes.every((v) => v.includes("Domain=playusvsus.com") && v.includes("Max-Age=0"))).toBe(true);
    writes.length = 0;
    clearMeasurement();
    for (const name of ["_ga", "_ga_TEST"]) {
      const removals = writes.filter((v) => v.startsWith(name + "=;") && v.includes("Max-Age=0"));
      expect(removals.some((v) => !v.includes("Domain="))).toBe(true);
      expect(removals.some((v) => v.includes("Domain=playusvsus.com"))).toBe(true);
    }
    expect(writes.some((v) => /^(uvu_measure|uvu_session|_garden)=/.test(v))).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
