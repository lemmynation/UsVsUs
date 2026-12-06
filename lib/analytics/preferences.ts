import { ATTRIBUTION_COOKIE, ATTRIBUTION_MAX_AGE_SECONDS, decodeAttribution, encodeAttribution } from "./attribution";
import { landingTouch } from "./campaign";

export const CONSENT_COOKIE = "uvu_measure";
export const SESSION_SOURCE = "uvu_session_src";
export const preferenceChange = "uvu-measure-change";

function cookie(name: string) {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(name + "="))
    ?.slice(name.length + 1);
}
function write(name: string, value: string, seconds: number) {
  document.cookie =
    name +
    "=" +
    value +
    "; Path=/; SameSite=Lax; Max-Age=" +
    seconds +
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
export function clearMeasurement() {
  try {
    for (const name of [
      ATTRIBUTION_COOKIE,
      SESSION_SOURCE,
      ...document.cookie
        .split("; ")
        .map((c) => c.split("=")[0])
        .filter((n) => /^_ga(?:_|$)/.test(n)),
    ])
      write(name, "", 0);
    for (const key of Object.keys(sessionStorage)) if (key.startsWith("uvu:measure:")) sessionStorage.removeItem(key);
  } catch {
    /* storage restrictions also prevent collection */
  }
}
export function chooseMeasurement(choice: "allow" | "decline") {
  try {
    write(CONSENT_COOKIE, choice, 180 * 86400);
    if (choice === "decline") clearMeasurement();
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
