/**
 * The app page a notification asks to open, or nothing. Notifications from a server cannot be
 * trusted, so only a plain page of this app ("/members/races") is accepted, never a website.
 */
export function inAppPath(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  return /^\/[A-Za-z0-9/_-]*$/.test(value) && !value.startsWith('//') ? value : undefined;
}
