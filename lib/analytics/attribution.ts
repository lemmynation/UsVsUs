import { campaignFields, safeTouch } from "./campaign";

export type Attribution = {
  source: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
  id?: string;
};
export const ATTRIBUTION_COOKIE = "uvu_src";
export const ATTRIBUTION_MAX_AGE_SECONDS = 30 * 86400;

export function encodeAttribution(a: Attribution): string {
  return campaignFields.map((key) => a[key] ?? "").join("|");
}

/** Accept the original three-field cookies and the six-field format. Revalidate every label. */
export function decodeAttribution(value: string | null | undefined): Attribution | null {
  if (!value) return null;
  try {
    const fields = decodeURIComponent(value).split("|");
    if (!fields[0]) return null;
    return safeTouch(Object.fromEntries(campaignFields.map((key, i) => [key, fields[i]])));
  } catch {
    return null;
  }
}

export function attributionProperties(a: Attribution | null): Record<string, string> {
  return a ? { ...a } : {};
}

/** Adds campaign tags to a link we hand out (invites, shared results), so arrivals are counted. */
export function withTags(url: string, source: string, medium?: string): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", source);
  if (medium) u.searchParams.set("utm_medium", medium);
  return u.toString();
}
