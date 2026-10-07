import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { LEGAL_ROUTES } from "@/lib/legal-routes";
import { NAV_ROUTES } from "@/lib/nav-routes";
import { SITE_URL } from "@/lib/seo";

/**
 * Every built page in both languages, each pointing at its translation.
 * That includes the Terms, Privacy and Cookies pages.
 */
const PAGES = [
  "",
  ...NAV_ROUTES.map((route) => `/${route}`),
  ...LEGAL_ROUTES.map((route) => `/${route}`),
];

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
