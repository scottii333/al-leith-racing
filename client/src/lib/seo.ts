import type { Metadata } from "next";

import { routing } from "@/i18n/routing";

import { localePath } from "./locale-path";

export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
);

export const SITE_NAME = "Al Leith Racing";

/**
 * Other ways people write the name when they search for it. Search engines
 * read these only from the structured data (never shown as visible words,
 * which Google treats as keyword stuffing), so "alleithracing", "Al-Leith"
 * or the Arabic name still lead to this site. Each one is sourced: the web
 * address (al-leithracing.com), the Instagram handle (alleithracing), the
 * TikTok handle (al.laith.stables), and the Arabic name the site's own
 * Arabic pages use (الليث للسباقات).
 * Google's guide: https://developers.google.com/search/docs/appearance/site-names
 */
export const SITE_ALTERNATE_NAMES = [
  "Al Leith Racing Club",
  "Al-Leith Racing",
  "AlLeith Racing",
  "Alleith Racing",
  "alleithracing",
  "al-leithracing.com",
  "Al Leith",
  "Al Laith Racing",
  "الليث للسباقات",
];

export function localeAlternates(
  locale: string,
  path = "",
): Metadata["alternates"] {
  return {
    canonical: localePath(locale, path),
    languages: {
      ...Object.fromEntries(
        routing.locales.map((l) => [l, localePath(l, path)]),
      ),
      "x-default": localePath(routing.defaultLocale, path),
    },
  };
}

/**
 * The title as shown in the tab and in a share card: the brand is added at the
 * end, unless the title already says it ("About Al Leith Racing").
 */
export const titleWithBrand = (title: string) =>
  title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;

/**
 * The share picture, built by `app/[locale]/opengraph-image.tsx` and
 * `twitter-image.tsx` (keep the size and words in step with them). It is named
 * here because a page that sets its own share tags would otherwise lose the
 * picture the layout adds automatically.
 */
const SHARE_IMAGE = {
  width: 1200,
  height: 630,
  alt: `${SITE_NAME} — thoroughbred racing stables`,
};

/**
 * What a link shows when it is shared (WhatsApp, X, Facebook, LinkedIn…).
 * `url` is the page's own address; the layout's site-wide defaults leave it
 * out, because they also cover the not-found page, which has no address of
 * its own.
 */
export function shareTags(
  locale: string,
  {
    title,
    description,
    url,
  }: { title: string; description: string; url?: string },
): Pick<Metadata, "openGraph" | "twitter"> {
  const arabic = locale === "ar";
  return {
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: arabic ? "ar_AR" : "en_US",
      alternateLocale: arabic ? ["en_US"] : ["ar_AR"],
      title: titleWithBrand(title),
      description,
      images: [{ url: `/${locale}/opengraph-image`, ...SHARE_IMAGE }],
      ...(url && { url }),
    },
    twitter: {
      card: "summary_large_image",
      title: titleWithBrand(title),
      description,
      images: [{ url: `/${locale}/twitter-image`, ...SHARE_IMAGE }],
    },
  };
}

/**
 * Everything a page tells search engines and link previews, set in one place:
 * title, description, canonical address, language links, and its own share
 * tags (a page that sets only a title would otherwise be shared with the
 * homepage's title and description). The tab title gets the brand added
 * unless it already contains it, so "Al Leith Racing news" is not followed by
 * a second "| Al Leith Racing".
 */
export function pageMetadata({
  locale,
  path = "",
  title,
  description,
}: {
  locale: string;
  path?: string;
  title: string;
  description: string;
}): Metadata {
  return {
    title: title.includes(SITE_NAME) ? { absolute: title } : title,
    description,
    alternates: localeAlternates(locale, path),
    ...shareTags(locale, {
      title,
      description,
      url: localePath(locale, path),
    }),
  };
}
