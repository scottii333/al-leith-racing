import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { LEGAL_ROUTES } from "@/lib/legal-routes";
import { NAV_ROUTES } from "@/lib/nav-routes";
import { SITE_URL } from "@/lib/seo";
import { localePath } from "@/lib/locale-path";

/**
 * Every built page in both languages, each pointing at its translation.
 * That includes the Terms, Privacy, Cookies and account deletion pages.
 */
const PAGES = [
  "",
  ...NAV_ROUTES.map((route) => `/${route}`),
  ...LEGAL_ROUTES.map((route) => `/${route}`),
];

/**
 * Pages built only from the wins list change when a win is added, so their
 * "last modified" is the newest win's date. Other pages mix in content with no
 * date, so they carry none rather than a guess.
 */
const LAST_WIN = ACHIEVEMENTS.at(-1)!.isoDate;
const LAST_MODIFIED: Record<string, string> = {
  "/achievements": LAST_WIN,
  "/news": LAST_WIN,
};

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (locale: string, path: string) =>
    new URL(localePath(locale, path), SITE_URL).toString();

  return routing.locales.flatMap((locale) =>
    PAGES.map((path) => ({
      url: url(locale, path),
      ...(LAST_MODIFIED[path] && { lastModified: LAST_MODIFIED[path] }),
      alternates: {
        languages: {
          ...Object.fromEntries(routing.locales.map((l) => [l, url(l, path)])),
          "x-default": url(routing.defaultLocale, path),
        },
      },
    })),
  );
}
