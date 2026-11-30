import { routing } from "@/i18n/routing";

/**
 * A page's address in one language ("/ar/about"). The English homepage is the
 * bare address "/", because Google only gives a site its name from the
 * homepage at the top of the domain, never from a folder like /en.
 */
export const localePath = (locale: string, path = "") =>
  path === "" && locale === routing.defaultLocale ? "/" : `/${locale}${path}`;
