import type { MetadataRoute } from "next";
import { OCCASIONS } from "@/lib/occasions";
import { siteOrigin } from "@/lib/site";

/** Public pages only. Rooms, invites, admin and "My packs" stay out (robots.ts / noindex). */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteOrigin();
  const paths = [
    "/",
    "/teams",
    ...OCCASIONS.map((o) => `/play/${o.slug}`),
    "/terms",
    "/privacy",
    "/support",
    "/refund",
    "/premium",
  ];
  return paths.map((path) => ({ url: `${base}${path}` }));
}
