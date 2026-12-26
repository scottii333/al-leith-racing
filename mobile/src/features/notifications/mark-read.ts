/** Where the open Notifications list stands, for deciding whether to tell our server it was seen. */
export type VisitMoment = {
  /** The list is what the person sees: not under another page, another tab or the lock screen. */
  onScreen: boolean;
  anyUnread: boolean;
  /** The list is being asked for again right now. */
  fetching: boolean;
  /** The last ask failed, so what is shown may be older than what our server holds. */
  failed: boolean;
  /** When the list's last good answer arrived, in milliseconds. */
  answeredAt: number;
  /** When the person opened Notifications this time, in milliseconds. */
  openedAt: number;
};

/**
 * True only when the rows on screen came from an answer of this visit: an old saved copy shown
 * while a new one loads (or fails) could hide notices the person has not seen.
 */
export function shouldMarkRead(moment: VisitMoment): boolean {
  const fresh = !moment.fetching && !moment.failed && moment.answeredAt >= moment.openedAt;
  return moment.onScreen && moment.anyUnread && fresh;
}
