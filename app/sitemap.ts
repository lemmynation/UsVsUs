import type { MetadataRoute } from "next";
import { chainReactionsEnabled } from "@/lib/env";
import { occasions } from "@/lib/occasions";
import { CONTENT_UPDATED } from "@/lib/seo";
import { siteOrigin } from "@/lib/site";

/** Public pages only. Rooms, invites, admin and "My packs" stay out (robots.ts / noindex). */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteOrigin();
  const landing = ["/", "/teams", ...occasions(chainReactionsEnabled()).map((o) => `/play/${o.slug}`)];
  const legal = ["/terms", "/privacy", "/support", "/refund", "/premium"];
  return [
    ...landing.map((path) => ({ url: `${base}${path}`, lastModified: CONTENT_UPDATED })),
    ...legal.map((path) => ({ url: `${base}${path}` })),
  ];
}
