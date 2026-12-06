import { describe, expect, it } from "vitest";
import { attributionProperties, decodeAttribution, encodeAttribution, withTags } from "@/lib/analytics/attribution";
import { landingTouch } from "@/lib/analytics/campaign";
import { reportPath } from "@/lib/analytics/measurement";

const base = "https://playusvsus.com";
const capture = (path: string, ref = "") => landingTouch(new URL(path, base), ref);
describe("campaign labels", () => {
  it("identifies release checks on both public and invitation landings", () => {
    for (const path of ["/", "/join/ABC234"]) {
      const touch = capture(path + "?utm_source=internal_qa&utm_medium=referral&utm_campaign=internal_qa");
      expect(touch).toEqual({ source: "internal_qa", medium: "referral", campaign: "internal_qa" });
    }
  });
  it("round-trips the six approved fields and recognizes the campaign landing", () => {
    const touch = capture(
      "/play/christmas-party?utm_source=Facebook&utm_medium=organic_social&utm_campaign=christmas_2026&utm_content=awards_night_20261206&utm_term=party_game&utm_id=xmas_20261206",
    );
    expect(touch).toEqual({
      source: "facebook",
      medium: "organic_social",
      campaign: "christmas_2026",
      content: "awards_night_20261206",
      term: "party_game",
      id: "xmas_20261206",
    });
    expect(decodeAttribution(encodeURIComponent(encodeAttribution(touch)))).toEqual(touch);
  });
  it("groups external traffic, recognizes Google search and excludes internal paths", () => {
    expect(capture("/", "https://www.google.com/search?q=private")).toEqual({ source: "google", medium: "organic" });
    expect(capture("/", "https://private-tenant.example/private")).toEqual({ source: "referral", medium: "referral" });
    for (const ref of ["", base + "/room/private", "not a url", "android-app://com.facebook.orca/"])
      expect(capture("/", ref)).toEqual({ source: "direct" });
  });
  it("groups invite destinations independently from typed codes", () => {
    expect(capture("/join/ABC234?utm_source=invite")).toEqual({ source: "invite", medium: "invite" });
    expect(capture("/join/ABC234?entry=code")).toEqual({ source: "direct" });
  });
  it("drops emails, arbitrary slugs and malformed cookies, including legacy inputs", () => {
    expect(
      capture("/?utm_source=ana@private.example&utm_content=private-room&utm_term=1234567890&utm_id=private"),
    ).toEqual({ source: "direct" });
    expect(decodeAttribution("facebook|social|xmas_awards_1206")).toEqual({
      source: "facebook",
      medium: "social",
      campaign: "xmas_awards_1206",
    });
    expect(decodeAttribution("Evil Source|private|secret")).toEqual({ source: "direct" });
    for (const cookie of ["", null, "|||", "%FF"]) expect(decodeAttribution(cookie)).toBeNull();
    expect(attributionProperties(null)).toEqual({});
  });
  it("keeps existing share links compatible", () => {
    expect(withTags("https://x.app/join/ABC234", "invite")).toBe("https://x.app/join/ABC234?utm_source=invite");
    expect(withTags("https://x.app/", "wrapped", "dare")).toBe("https://x.app/?utm_source=wrapped&utm_medium=dare");
  });
  it("only reports known public routes and generic private categories", () => {
    expect(reportPath("/room/private")).toBe("/room");
    expect(reportPath("/join/ABC234")).toBe("/join/invite");
    for (const path of [
      "/party",
      "/admin/metrics",
      "/dev/fake-checkout/secret",
      "/play/private",
      "/api/events",
      "/room/private/export",
    ])
      expect(reportPath(path)).toBeNull();
  });
});
