import { expect, it } from "vitest";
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
