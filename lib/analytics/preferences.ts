import { ATTRIBUTION_COOKIE, ATTRIBUTION_MAX_AGE_SECONDS, decodeAttribution, encodeAttribution } from "./attribution";
import { landingTouch } from "./campaign";

export const CONSENT_COOKIE = "uvu_measure";
export const VISITOR = "uvu_visitor";
export const VISIT = "uvu_visit";
export const SESSION_SOURCE = "uvu_session_src";
export const preferenceChange = "uvu-measure-change";

function cookie(name: string) {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(name + "="))
    ?.slice(name.length + 1);
}
function write(name: string, value: string, seconds: number, domain?: string) {
  document.cookie =
    name +
    "=" +
    value +
    "; Path=/; SameSite=Lax; Max-Age=" +
    seconds +
    (domain ? "; Domain=" + domain : "") +
    (location.protocol === "https:" ? "; Secure" : "");
}
export function preference(): "allow" | "decline" | "unset" | "blocked" {
  try {
    if (
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl ||
      navigator.doNotTrack === "1"
    )
      return "blocked";
    const value = cookie(CONSENT_COOKIE);
    return value === "allow" || value === "decline" ? value : "unset";
  } catch {
    return "blocked";
  }
}
/** Older versions of the tag used domain cookies with a longer lifetime.
 * Remove those before starting the host-only tag, even for returning opt-ins. */
export function clearGoogleCookies(scope: "legacy" | "all") {
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (!/^_ga(?:_[A-Za-z0-9_-]+)?$/.test(name)) continue;
    if (scope === "all") write(name, "", 0);
    if (location.hostname === "playusvsus.com") write(name, "", 0, location.hostname);
  }
}
export function clearMeasurement() {
  try {
    write(ATTRIBUTION_COOKIE, "", 0);
    write(SESSION_SOURCE, "", 0);
    write(VISITOR, "", 0);
    write(VISIT, "", 0);
    clearGoogleCookies("all");
    for (const key of Object.keys(sessionStorage)) if (key.startsWith("uvu:measure:")) sessionStorage.removeItem(key);
  } catch {
    /* storage restrictions also prevent collection */
  }
}
export function chooseMeasurement(choice: "allow" | "decline") {
  try {
    write(CONSENT_COOKIE, choice, 180 * 86400);
    if (choice === "decline") clearMeasurement();
    else rememberVisit();
    try {
      localStorage.setItem(preferenceChange, String(Date.now()));
    } catch {
      /* same-tab update still works */
    }
    window.dispatchEvent(new Event(preferenceChange));
  } catch {
    /* blocked cookies */
  }
}

// Called only after opt-in. Both cookies contain public labels, never visitor identifiers.
export function touches() {
  const visit = landingTouch(new URL(location.href), document.referrer);
  const savedFirst = decodeAttribution(cookie(ATTRIBUTION_COOKIE));
  const first = savedFirst ?? visit;
  const savedSession = decodeAttribution(cookie(SESSION_SOURCE));
  const session = savedSession ?? visit;
  if (!savedFirst) write(ATTRIBUTION_COOKIE, encodeURIComponent(encodeAttribution(first)), ATTRIBUTION_MAX_AGE_SECONDS);
  write(SESSION_SOURCE, encodeURIComponent(encodeAttribution(session)), 1800);
  return { first, session };
}

// Random optional identifiers. Neither cookie confers membership or authorizes a request.
export function rememberVisit() {
  try {
    if (preference() !== "allow") return;
    if (!cookie(VISITOR)) write(VISITOR, crypto.randomUUID(), 90 * 86400);
    write(VISIT, cookie(VISIT) || crypto.randomUUID(), 1800);
  } catch {
    /* no linkage when first-party storage is unavailable */
  }
}
