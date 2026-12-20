import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Shorter tokens are ignored (admin stays off): they'd be guessable. */
export const MIN_ADMIN_TOKEN_LENGTH = 16;

export function usableAdminToken(value: string | undefined): string | null {
  const token = value?.trim();
  return token && token.length >= MIN_ADMIN_TOKEN_LENGTH ? token : null;
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const ADMIN_SESSION_SECONDS = 7 * 24 * 60 * 60;

function signature(token: string, expires: number): string {
  return createHmac("sha256", token)
    .update("uvu-admin-v2:" + expires)
    .digest("base64url");
}

/** Expiry is checked by the server as well as the browser. Token rotation invalidates all sessions. */
export function adminCookieValue(token: string, now = Date.now()): string {
  const expires = Math.floor(now / 1000) + ADMIN_SESSION_SECONDS;
  return expires + "." + signature(token, expires);
}

export function isCorrectAdminToken(token: string, attempt: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(token), digest(attempt));
}

export function isValidAdminCookie(token: string, cookie: string | undefined, now = Date.now()): boolean {
  const parts = cookie?.match(/^(\d{10})\.([A-Za-z0-9_-]{43})$/);
  if (!parts) return false;
  const expires = Number(parts[1]);
  return expires > Math.floor(now / 1000) && safeEqual(signature(token, expires), parts[2]);
}
