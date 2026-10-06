import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { NAV_ROUTES } from "@/lib/nav-routes";
import { SITE_URL } from "@/lib/seo";

/**
 * Every built page in both languages, each pointing at its translation.
 * The Terms, Privacy and Cookies pages are left out until they have real text.
 */
const PAGES = ["", ...NAV_ROUTES.map((route) => `/${route}`)];

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (locale: string, path: string) =>
    new URL(`/${locale}${path}`, SITE_URL).toString();

  return routing.locales.flatMap((locale) =>
    PAGES.map((path) => ({
      url: url(locale, path),
      alternates: {
        languages: {
          ...Object.fromEntries(routing.locales.map((l) => [l, url(l, path)])),
          "x-default": url(routing.defaultLocale, path),
        },
      },
    })),
  );
}
