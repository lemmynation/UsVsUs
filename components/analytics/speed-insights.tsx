"use client";

import { SpeedInsights as VercelSpeedInsights } from "@vercel/speed-insights/next";
import type { ComponentProps } from "react";

type BeforeSend = NonNullable<ComponentProps<typeof VercelSpeedInsights>["beforeSend"]>;

/** Room ids and join codes never leave the phone: they're masked, and query strings dropped. */
export const maskSpeedEvent: BeforeSend = (event) => {
  const url = new URL(event.url);
  url.pathname = url.pathname.replace(/^\/(room|join)\/[^/]+/, "/$1/[id]");
  return { ...event, url: url.origin + url.pathname };
};

/** Page-speed numbers (load, tap response) from real phones, via Vercel. No cookies. */
export function SpeedInsights() {
  return <VercelSpeedInsights beforeSend={maskSpeedEvent} />;
}
