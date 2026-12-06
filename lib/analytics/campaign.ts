import type { Attribution } from "./attribution";

// Public campaign vocabulary. Adding a tracker campaign means reviewing its public labels here.
export const campaignValues = {
  source: [
    "facebook", "tiktok", "youtube", "google", "influencer", "invite", "wrapped", "direct", "referral", "internal_qa",
  ],
  medium: ["organic_social", "organic", "referral", "invite", "social", "share", "card", "dare"],
  campaign: ["christmas_2026", "xmas_awards_1206", "sunday-fam", "beta1", "internal_qa"],
  content: ["awards_night_20261206"],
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
