/**
 * Blocks writes to our API that a browser makes on behalf of another website (CSRF).
 * The session cookie is SameSite=Lax, so such a request arrives without it, but the
 * server would then issue a fresh cookie and overwrite the player's identity (and the
 * packs that follow their phone). Browsers send Origin / Sec-Fetch-Site on every
 * cross-site POST; server-to-server calls (payment webhook, cron) send neither and pass.
 */
export function isCrossSiteWrite(method: string, headers: Headers, expectedOrigin: string): boolean {
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return false;
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return true;
  const origin = headers.get("origin");
  if (origin === null) return false;
  try {
    const parsed = new URL(origin);
    return parsed.origin !== expectedOrigin || origin !== parsed.origin;
  } catch {
    return true; // "null" (sandboxed frame) or garbage
  }
}
