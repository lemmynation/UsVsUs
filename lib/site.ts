/** Absolute URLs for link previews and the sitemap: the configured site address, else Vercel's production domain. */
export function siteUrl(): URL | undefined {
  const raw =
    process.env.APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined);
  try {
    return raw ? new URL(raw) : undefined;
  } catch {
    return undefined;
  }
}

/** The site's origin for absolute links (sitemap, robots, structured data); production's when unset. */
export const siteOrigin = () => siteUrl()?.origin ?? "https://us-vs-us-chi.vercel.app";
