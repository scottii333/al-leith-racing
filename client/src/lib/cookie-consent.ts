/**
 * What the visitor chose in the cookie banner, kept in this browser only
 * (`localStorage`). "Essential" storage — what the site needs to work, like
 * remembering light or dark — is always allowed; everything else is off until
 * the visitor allows it. Anything optional added later (analytics, say) must
 * check `hasConsent()` before it starts.
 */
const KEY = "alr-cookie-consent";
const VERSION = 1;

export type CookieConsent = { analytics: boolean };

/** Fired to reopen the banner, for the footer's "Cookie settings". */
export const OPEN_COOKIE_SETTINGS = "alr:open-cookie-settings";
/** Fired after a choice is saved. */
export const COOKIE_CONSENT_CHANGED = "alr:cookie-consent-changed";

export function readConsent(): CookieConsent | null {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (stored?.version !== VERSION || typeof stored.analytics !== "boolean") {
      return null;
    }
    return { analytics: stored.analytics };
  } catch {
    return null;
  }
}

export function saveConsent(consent: CookieConsent) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...consent, version: VERSION }));
  } catch {}
  window.dispatchEvent(
    new CustomEvent(COOKIE_CONSENT_CHANGED, { detail: consent }),
  );
}

/** True only if the visitor has said yes to this kind of optional cookie. */
export function hasConsent(kind: keyof CookieConsent): boolean {
  return readConsent()?.[kind] === true;
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS));
}
