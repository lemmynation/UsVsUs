import { describe, expect, it } from "vitest";
import { maskSpeedEvent } from "@/components/analytics/speed-insights";

const mask = (url: string) => (maskSpeedEvent({ type: "vital", url }) as { url: string }).url;

describe("maskSpeedEvent", () => {
  it("never sends room ids, join codes or query strings", () => {
    expect(mask("https://x.app/room/0b6f3c1e-1111-2222-3333-444455556666?payment=ok")).toBe("https://x.app/room/[id]");
    expect(mask("https://x.app/join/ABC234")).toBe("https://x.app/join/[id]");
    expect(mask("https://x.app/play/barkada?utm_source=fb#top")).toBe("https://x.app/play/barkada");
  });

  it("masks Web Analytics page views the same way and drops unlisted pages", () => {
    expect(maskSpeedEvent({ type: "pageview", url: "https://x.app/join/ABC234?utm_source=invite" })).toEqual({
      type: "pageview",
      url: "https://x.app/join/[id]",
    });
    expect(maskSpeedEvent({ type: "pageview", url: "https://x.app/admin/metrics" })).toBeNull();
  });
});
