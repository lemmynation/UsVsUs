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

// Every link in marketing's December 2026 TRACKING-LINKS.csv (Dec 6 Awards Night + Phase 1, Dec 7–13).
const DECEMBER_LINKS = [
  "https://playusvsus.com/play/christmas-party?utm_source=facebook&utm_medium=social&utm_campaign=xmas_awards_1206&utm_content=awards_night_20261206",
  "https://playusvsus.com/play/christmas-party?utm_source=tiktok&utm_medium=social&utm_campaign=xmas_awards_1206&utm_content=awards_night_20261206",
  "https://playusvsus.com/play/christmas-party?utm_source=youtube&utm_medium=social&utm_campaign=xmas_awards_1206&utm_content=awards_night_20261206",
  "https://playusvsus.com/?utm_source=facebook&utm_medium=organic_social&utm_campaign=december_2026_1207&utm_content=friendship_challenge_20261207",
  "https://playusvsus.com/?utm_source=tiktok&utm_medium=organic_social&utm_campaign=december_2026_1207&utm_content=friendship_challenge_20261207",
  "https://playusvsus.com/?utm_source=youtube&utm_medium=organic_social&utm_campaign=december_2026_1207&utm_content=friendship_challenge_20261207",
  "https://playusvsus.com/?utm_source=facebook&utm_medium=organic_social&utm_campaign=december_2026_1208&utm_content=christmas_party_20261208",
  "https://playusvsus.com/?utm_source=tiktok&utm_medium=organic_social&utm_campaign=december_2026_1208&utm_content=christmas_party_20261208",
  "https://playusvsus.com/?utm_source=youtube&utm_medium=organic_social&utm_campaign=december_2026_1208&utm_content=christmas_party_20261208",
  "https://playusvsus.com/?utm_source=facebook&utm_medium=organic_social&utm_campaign=december_2026_1209&utm_content=how_to_play_20261209",
  "https://playusvsus.com/?utm_source=tiktok&utm_medium=organic_social&utm_campaign=december_2026_1209&utm_content=how_to_play_20261209",
  "https://playusvsus.com/?utm_source=youtube&utm_medium=organic_social&utm_campaign=december_2026_1209&utm_content=how_to_play_20261209",
  "https://playusvsus.com/play/couples?utm_source=facebook&utm_medium=organic_social&utm_campaign=december_2026_1210&utm_content=couples_challenge_20261210",
  "https://playusvsus.com/play/couples?utm_source=tiktok&utm_medium=organic_social&utm_campaign=december_2026_1210&utm_content=couples_challenge_20261210",
  "https://playusvsus.com/play/couples?utm_source=youtube&utm_medium=organic_social&utm_campaign=december_2026_1210&utm_content=couples_challenge_20261210",
  "https://playusvsus.com/play/barkada?utm_source=facebook&utm_medium=organic_social&utm_campaign=december_2026_1211&utm_content=friendship_awards_20261211",
  "https://playusvsus.com/play/barkada?utm_source=tiktok&utm_medium=organic_social&utm_campaign=december_2026_1211&utm_content=friendship_awards_20261211",
  "https://playusvsus.com/play/barkada?utm_source=youtube&utm_medium=organic_social&utm_campaign=december_2026_1211&utm_content=friendship_awards_20261211",
  "https://playusvsus.com/?utm_source=facebook&utm_medium=organic_social&utm_campaign=december_2026_1212&utm_content=weekend_game_night_20261212",
  "https://playusvsus.com/?utm_source=tiktok&utm_medium=organic_social&utm_campaign=december_2026_1212&utm_content=weekend_game_night_20261212",
  "https://playusvsus.com/?utm_source=youtube&utm_medium=organic_social&utm_campaign=december_2026_1212&utm_content=weekend_game_night_20261212",
  "https://playusvsus.com/play/christmas-party?utm_source=facebook&utm_medium=organic_social&utm_campaign=december_2026_1213&utm_content=christmas_party_challenge_20261213",
  "https://playusvsus.com/play/christmas-party?utm_source=tiktok&utm_medium=organic_social&utm_campaign=december_2026_1213&utm_content=christmas_party_challenge_20261213",
  "https://playusvsus.com/play/christmas-party?utm_source=youtube&utm_medium=organic_social&utm_campaign=december_2026_1213&utm_content=christmas_party_challenge_20261213",
  "https://playusvsus.com/?utm_source=youtube&utm_medium=organic_social&utm_campaign=december_2026&utm_content=youtube_profile",
  "https://playusvsus.com/?utm_source=tiktok&utm_medium=organic_social&utm_campaign=december_2026&utm_content=tiktok_profile",
  "https://playusvsus.com/?utm_source=facebook&utm_medium=paid_social&utm_campaign=december_validation_2026&utm_content=christmas_party_paid",
  "https://playusvsus.com/play/christmas-party?utm_source=facebook&utm_medium=paid_social&utm_campaign=december_validation_2026&utm_content=awards_night_paid",
  "https://playusvsus.com/?utm_source=facebook&utm_medium=paid_social&utm_campaign=december_validation_2026&utm_content=friendship_challenge_paid",
];

describe("December 2026 tracking links", () => {
  it("keep exactly their four labels on landing", () => {
    expect(DECEMBER_LINKS).toHaveLength(29);
    for (const link of DECEMBER_LINKS) {
      const q = new URL(link).searchParams;
      expect(landingTouch(new URL(link), "")).toEqual({
        source: q.get("utm_source"),
        medium: q.get("utm_medium"),
        campaign: q.get("utm_campaign"),
        content: q.get("utm_content"),
      });
    }
  });
  it("tells paid and organic Facebook apart, and each platform from the others", () => {
    const paid = capture(
      "/?utm_source=facebook&utm_medium=paid_social&utm_campaign=december_validation_2026&utm_content=christmas_party_paid",
    );
    expect(paid.medium).toBe("paid_social");
    const keys = new Set(DECEMBER_LINKS.map((l) => JSON.stringify(landingTouch(new URL(l), ""))));
    expect(keys.size).toBe(DECEMBER_LINKS.length);
  });
  it("still drops labels that are not on the list", () => {
    expect(capture("/?utm_source=facebook&utm_medium=paid_social&utm_campaign=december_2026_1299")).toEqual({
      source: "facebook",
      medium: "paid_social",
    });
  });
});

describe("series labels (Dec 2026 on)", () => {
  it("keeps <series>_<MMDD> campaigns and <series>_<YYYYMMDD> content without listing each one", () => {
    expect(
      capture(
        "/play/couples?utm_source=tiktok&utm_medium=organic_social&utm_campaign=guess_their_answer_1214&utm_content=guess_their_answer_20261214",
      ),
    ).toEqual({
      source: "tiktok",
      medium: "organic_social",
      campaign: "guess_their_answer_1214",
      content: "guess_their_answer_20261214",
    });
    expect(capture("/?utm_source=facebook&utm_campaign=Receipts_0131&utm_content=receipts_20270131")).toMatchObject({
      campaign: "receipts_0131",
      content: "receipts_20270131",
    });
    expect(capture("/?utm_campaign=host_notes_0229").campaign).toBe("host_notes_0229");
  });
  it("drops unknown series, impossible dates, free text and labels in the wrong field", () => {
    for (const [campaign, content] of [
      ["guess_my_name_1214", "guess_my_name_20261214"],
      ["the_verdict_1332", "the_verdict_20261332"],
      ["the_verdict_0230", "the_verdict_20270229"],
      ["the_verdict_20261214", "the_verdict_1214"],
      ["receipts_1214_maria", "receipts_maria_20261214"],
      ["receipts_", "receipts_19991214"],
    ]) {
      const touch = capture(`/?utm_source=facebook&utm_campaign=${campaign}&utm_content=${content}`);
      expect(touch).toEqual({ source: "facebook" });
    }
    expect(capture("/?utm_term=receipts_1214&utm_id=receipts_20261214")).toEqual({ source: "direct" });
  });
});
