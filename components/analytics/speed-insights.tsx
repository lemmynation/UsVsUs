"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights as VercelSpeedInsights } from "@vercel/speed-insights/next";
import { preference } from "@/lib/analytics/preferences";
import { reportPath } from "@/lib/analytics/measurement";

/** Room ids and join codes never leave the phone: they're masked, and query strings dropped. */
export function maskSpeedEvent<E extends { url: string }>(event: E): E | null {
  const url = new URL(event.url);
  if (!reportPath(url.pathname)) return null;
  url.pathname = url.pathname.replace(/^\/(room|join)\/[^/]+/, "/$1/[id]");
  return { ...event, url: url.origin + url.pathname };
}

const allowed = <E extends { url: string }>(event: E) => (preference() === "allow" ? maskSpeedEvent(event) : null);

/** Page-speed numbers (load, tap response) from real phones, via Vercel. No cookies. */
export function SpeedInsights() {
  return <VercelSpeedInsights beforeSend={allowed} />;
}

/** Page views, visitors and referrers in Vercel Web Analytics. No cookies; campaigns are GA4's job. */
export function WebAnalytics() {
  return <Analytics beforeSend={allowed} />;
}
