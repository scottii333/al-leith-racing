/**
 * Whether the visitor has closed the cookie notice, kept in this browser only (`localStorage`).
 * An answer saved by the old banner counts as closed and never as a yes, so anything optional added later has to ask.
 */
const KEY = "alr-cookie-consent";

/** Fired to show the notice again, for the footer's "Cookie notice". */
export const OPEN_COOKIE_NOTICE = "alr:open-cookie-notice";

export function noticeWasClosed(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

export function saveNoticeClosed() {
  try {
    localStorage.setItem(KEY, "closed");
  } catch {}
}

export function openCookieNotice() {
  window.dispatchEvent(new Event(OPEN_COOKIE_NOTICE));
}
