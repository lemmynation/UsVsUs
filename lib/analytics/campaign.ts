import type { Attribution } from "./attribution";

// Public campaign vocabulary. Adding a tracker campaign means reviewing its public labels here.
export const campaignValues = {
  source: [
    "facebook",
    "tiktok",
    "youtube",
    "google",
    "influencer",
    "invite",
    "wrapped",
    "direct",
    "referral",
    "internal_qa",
  ],
  medium: ["organic_social", "organic", "referral", "invite", "social", "share", "card", "dare", "paid_social"],
  campaign: [
    "first_pick",
    "barkada_2026",
    "christmas_2026",
    "xmas_awards_1206",
    "sunday-fam",
    "beta1",
    "internal_qa",
    // December 2026 Phase 1 (marketing TRACKING-LINKS.csv)
    "december_2026",
    "december_2026_1207",
    "december_2026_1208",
    "december_2026_1209",
    "december_2026_1210",
    "december_2026_1211",
    "december_2026_1212",
    "december_2026_1213",
    "december_validation_2026",
  ],
  content: [
    "awards_night_20261206",
    "friendship_challenge_20261207",
    "christmas_party_20261208",
    "how_to_play_20261209",
    "couples_challenge_20261210",
    "friendship_awards_20261211",
    "weekend_game_night_20261212",
    "christmas_party_challenge_20261213",
    "youtube_profile",
    "tiktok_profile",
    "christmas_party_paid",
    "awards_night_paid",
    "friendship_challenge_paid",
  ],
  term: ["party_game", "christmas_party"],
  id: ["xmas_20261206"],
} as const;
export type CampaignField = keyof typeof campaignValues;
export const campaignFields = Object.keys(campaignValues) as CampaignField[];

export function approved(field: CampaignField, value?: string | null) {
  const label = value?.trim().toLowerCase();
  return label && (campaignValues[field] as readonly string[]).includes(label) ? label : undefined;
}

export function safeTouch(input?: Partial<Attribution> | null): Attribution {
  const touch: Attribution = { source: approved("source", input?.source) ?? "direct" };
  for (const field of campaignFields) {
    const value = approved(field, input?.[field]);
    if (value) touch[field] = value;
  }
  return touch;
}

export function landingTouch(url: URL, referrer: string): Attribution {
  let host = "";
  try {
    const ref = new URL(referrer);
    if (["http:", "https:"].includes(ref.protocol)) host = ref.hostname;
  } catch {
    /* direct */
  }
  const external = host && host !== url.hostname;
  const family =
    external &&
    (host === "google.com.ph" || host.endsWith(".google.com.ph")
      ? "google"
      : ["google", "facebook", "youtube", "tiktok"].find(
          (name) => host === name + ".com" || host.endsWith("." + name + ".com"),
        ));
  const invitation =
    url.searchParams.get("entry") !== "code" &&
    /^\/join\/[^/]+$/.test(url.pathname) &&
    (!host || external || url.searchParams.get("utm_source") === "invite");
  const touch = safeTouch(Object.fromEntries(campaignFields.map((key) => [key, url.searchParams.get("utm_" + key)])));
  if (!approved("source", url.searchParams.get("utm_source"))) {
    touch.source = invitation ? "invite" : family || (external ? "referral" : "direct");
  }
  if (!touch.medium && touch.source === "invite") touch.medium = "invite";
  if (!touch.medium && external) touch.medium = family === "google" ? "organic" : "referral";
  return touch;
}
