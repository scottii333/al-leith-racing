import { defineRouting } from "next-intl/routing";

export const locales = ["en", "ar"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const rtlLocales: readonly Locale[] = ["ar"];

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "always",
  // The pages state their own hreflang tags (lib/seo.ts); the extra HTTP header
  // would point x-default somewhere else.
  alternateLinks: false,
});
