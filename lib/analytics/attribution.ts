/**
 * Where a visit came from, kept deliberately coarse (privacy): a campaign tag from the link
 * (`utm_source` / `utm_medium` / `utm_campaign`) or else the linking site's host name — never
 * the full referring address, never anything about the person. Pure, so it's unit-tested;
 * used in the browser (to tag a visit) and on the server (to tag rooms and joins).
 */

export interface Attribution {
  /** "invite", "facebook", "l.messenger.com", … or "direct" when there's no tag and no outside referrer. */
  source: string;
  medium?: string;
  campaign?: string;
}

/** First-touch cookie: set on a player's first visit, read when they create or join a room. */
export const ATTRIBUTION_COOKIE = "uvu_src";
export const ATTRIBUTION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

/** Lower-case, only [a-z0-9._-], at most 40 characters; null when nothing usable is left. */
export function cleanTag(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || null;
}

/** The referring site's host (without "www."), or null for our own site, apps and bad values. */
export function referrerHost(referrer: string | null | undefined, ownHost: string): string | null {
  if (!referrer) return null;
  try {
    const url = new URL(referrer);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (!host || host === ownHost.toLowerCase().replace(/^www\./, "")) return null;
    return cleanTag(host);
  } catch {
    return null;
  }
}

/** Attribution for one visit: link tags win over the referrer; neither means "direct". */
export function attributionFor(search: string, referrer: string | null | undefined, ownHost: string): Attribution {
  const params = new URLSearchParams(search);
  const source = cleanTag(params.get("utm_source")) ?? referrerHost(referrer, ownHost) ?? "direct";
  const medium = cleanTag(params.get("utm_medium"));
  const campaign = cleanTag(params.get("utm_campaign"));
  return { source, ...(medium ? { medium } : {}), ...(campaign ? { campaign } : {}) };
}

/** Cookie value: `source|medium|campaign` (each already cleaned, so "|" can't appear inside). */
export function encodeAttribution(a: Attribution): string {
  return [a.source, a.medium ?? "", a.campaign ?? ""].join("|");
}

/** Reads a cookie value back, re-cleaning everything (a cookie is user-controlled input). */
export function decodeAttribution(value: string | null | undefined): Attribution | null {
  if (!value) return null;
  const [rawSource, rawMedium, rawCampaign] = decodeURIComponent(value).split("|");
  const source = cleanTag(rawSource);
  if (!source) return null;
  const medium = cleanTag(rawMedium);
  const campaign = cleanTag(rawCampaign);
  return { source, ...(medium ? { medium } : {}), ...(campaign ? { campaign } : {}) };
}

/** Event properties for an attribution (only the fields that are set). */
export function attributionProperties(a: Attribution | null): Record<string, string> {
  if (!a) return {};
  return {
    source: a.source,
    ...(a.medium ? { medium: a.medium } : {}),
    ...(a.campaign ? { campaign: a.campaign } : {}),
  };
}

/** Adds campaign tags to a link we hand out (invites, shared results), so arrivals are counted. */
export function withTags(url: string, source: string, medium?: string): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", source);
  if (medium) u.searchParams.set("utm_medium", medium);
  return u.toString();
}
