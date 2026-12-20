/**
 * Error text and paths go into analytics, so strip anything that could identify
 * a person or a room: query strings, UUIDs, emails, long tokens. Keep it short.
 */
export function sanitizeErrorText(text: string, max = 300): string {
  return text
    .replace(/\/join\/[^\s/?#]+/gi, "/join/:code")
    .replace(/[?#][^\s"']*/g, "")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ":id")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, ":email")
    .replace(/\b(sk|pk|sb|whsk)_[A-Za-z0-9_]{6,}/g, ":key")
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, ":token")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** "/room/:id", "/join/:code" — route shape only, never the actual room. */
export function sanitizePath(path: string): string {
  const clean = path.split(/[?#]/, 1)[0];
  if (/^\/join\/[^/]+$/.test(clean)) return "/join/:code";
  if (/^\/room\/[^/]+$/.test(clean)) return "/room/:id";
  if (/^\/api\/rooms\/[^/]+/.test(clean)) return "/api/rooms/:id";
  if (
    /^\/(?:create|join|party|terms|privacy|refund|premium|support|packs|teams|admin\/metrics|api\/(?:events|errors|rooms))?$/.test(
      clean,
    )
  )
    return clean;
  return "/other";
}

/** Next error digests are short decimal identifiers, never arbitrary text. */
export function sanitizeDigest(value: unknown): string | null {
  return typeof value === "string" && /^\d{1,16}$/.test(value) ? value : null;
}
