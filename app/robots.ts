import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site";

/**
 * Rooms and admin pages are private: keep crawlers out. Invite pages (/join/) stay
 * crawlable so Messenger/Facebook can build link previews; they carry noindex instead.
 * Every crawler (search and AI assistants alike) may read the public pages and /llms.txt.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/room/", "/admin/", "/api/", "/dev/"] },
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
