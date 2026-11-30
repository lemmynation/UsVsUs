import { describe, expect, it } from "vitest";
import {
  attributionFor,
  attributionProperties,
  cleanTag,
  decodeAttribution,
  encodeAttribution,
  referrerHost,
  withTags,
} from "@/lib/analytics/attribution";

const OWN = "us-vs-us-chi.vercel.app";

describe("attribution", () => {
  it("prefers link tags, cleaned and lower-cased", () => {
    expect(attributionFor("?utm_source=Facebook&utm_medium=Group Post&utm_campaign=Beta_1", "", OWN)).toEqual({
      source: "facebook",
      medium: "group-post",
      campaign: "beta_1",
    });
  });

  it("falls back to the referring site's host only, never the full address", () => {
    expect(attributionFor("", "https://www.reddit.com/r/Philippines/comments/abc?ref=me", OWN)).toEqual({
      source: "reddit.com",
    });
  });

  it("treats our own site, apps and junk as direct", () => {
    expect(attributionFor("", `https://${OWN}/create`, OWN)).toEqual({ source: "direct" });
    expect(attributionFor("", "android-app://com.facebook.orca/", OWN)).toEqual({ source: "direct" });
    expect(attributionFor("", "not a url", OWN)).toEqual({ source: "direct" });
    expect(attributionFor("", "", OWN)).toEqual({ source: "direct" });
  });

  it("caps tag length and strips anything that could carry personal data or markup", () => {
    expect(cleanTag("a".repeat(100))).toHaveLength(40);
    expect(cleanTag("<script>alert(1)</script>")).toBe("script-alert-1-script");
    expect(cleanTag("   ")).toBeNull();
    expect(referrerHost("https://WWW.Example.COM/x", OWN)).toBe("example.com");
  });

  it("round-trips through the cookie, re-cleaning what comes back", () => {
    const a = { source: "invite", medium: "share" };
    expect(decodeAttribution(encodeURIComponent(encodeAttribution(a)))).toEqual(a);
    expect(decodeAttribution("Evil Source|<b>|x y")).toEqual({ source: "evil-source", medium: "b", campaign: "x-y" });
    expect(decodeAttribution("")).toBeNull();
    expect(decodeAttribution("|||")).toBeNull();
  });

  it("turns an attribution into event properties with only the fields that are set", () => {
    expect(attributionProperties({ source: "direct" })).toEqual({ source: "direct" });
    expect(attributionProperties(null)).toEqual({});
  });

  it("tags links we hand out", () => {
    expect(withTags("https://x.app/join/ABC234", "invite")).toBe("https://x.app/join/ABC234?utm_source=invite");
    expect(withTags("https://x.app/?a=1", "wrapped", "share")).toBe(
      "https://x.app/?a=1&utm_source=wrapped&utm_medium=share",
    );
  });
});
