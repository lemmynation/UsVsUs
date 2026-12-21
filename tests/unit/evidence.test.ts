import { expect, it } from "vitest";
import { deployment, delivery, linkage } from "@/lib/analytics/evidence";
import { uniqueDeliveries } from "@/lib/analytics/delivery";
import { clientProperties } from "@/lib/analytics/client-properties";
const id = "b4a51f2f-6a81-4be3-8dd1-a187a4a403a9";
it("separates private deployment evidence from untrusted requests and production", () => {
  const study = {
    USVSUS_COHORT: "verified_external",
    USVSUS_PRIVATE_STUDY: "1",
    USVSUS_E2E: "1",
    ROOM_STORE: "memory",
  };
  expect(deployment({ ...study, VERCEL_ENV: "production" }).cohort).toBe("unknown");
  expect(deployment({ VERCEL_ENV: "preview", USVSUS_COHORT: "qa" }).cohort).toBe("unknown");
  expect(deployment({ ...study, VERCEL_ENV: "preview" }).cohort).toBe("verified_external");
  expect(deployment(study).cohort).toBe("automated");
  expect(deployment({ NODE_ENV: "development" }).cohort).toBe("development");
  for (const key of ["visitor", "environment", "cohort", "build", "eventId", "nickname", "answer", "roomCode"])
    expect(clientProperties("landing_view", { [key]: id })).toBeNull();
});
it("does not link opt-outs, invalid identifiers, or separate purposes", () => {
  expect(linkage(false, id, id, "?1")).toEqual({});
  const props = linkage(true, id, id, "?1");
  expect(props.platform).toBe("mobile");
  expect(props.visitor).not.toBe(props.visit);
  expect(JSON.stringify(props)).not.toContain(id);
  expect(linkage(true, "bad", "bad")).toEqual({ platform: "unknown" });
});
it("counts a replay once and preserves legacy rows, other actions and fresh deliveries", () => {
  const eventName = "landing_view";
  const e = {
    eventName,
    properties: { schema: 2, eventId: delivery(eventName, id) },
    anonymousSessionId: null,
    roomId: null,
    createdAt: "2026-01-01T00:00:00Z",
  };
  const legacy = { ...e, properties: {} };
  expect(uniqueDeliveries([e, e, legacy, legacy, { ...e, eventName: "invite_opened" }])).toHaveLength(4);
  expect(delivery(eventName, id)).toBe(e.properties.eventId);
  expect(delivery(eventName)).not.toBe(delivery(eventName));
});
