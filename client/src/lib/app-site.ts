/** The members app's own web address, where its one-page introduction lives. */
export const APP_URL = new URL("https://app.al-leithracing.com");

/** Where that page sits inside this website; the proxy shows it at the app address. */
export const MEMBERS_APP_PATH = "/members-app";

// app.localhost lets the tests and this computer open the real app address without DNS.
const APP_HOSTNAMES: ReadonlySet<string> = new Set([
  APP_URL.hostname,
  "app.localhost",
]);

/** Whether a request's Host header is the app's address (the port is ignored). */
export function isAppHost(host: string | null): boolean {
  if (!host) return false;
  return APP_HOSTNAMES.has(host.split(":")[0].toLowerCase());
}
