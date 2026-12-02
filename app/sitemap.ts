import type { MetadataRoute } from "next";
import { OCCASIONS } from "@/lib/occasions";
import { siteUrl } from "@/lib/site";

/** Public pages only. Rooms, invites, admin and "My packs" stay out (robots.ts / noindex). */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl()?.origin ?? "https://us-vs-us-chi.vercel.app";
  const paths = ["/", "/teams", ...OCCASIONS.map((o) => `/play/${o.slug}`), "/terms", "/privacy"];
  return paths.map((path) => ({ url: `${base}${path}` }));
}
