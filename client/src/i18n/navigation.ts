import { createNavigation } from "next-intl/navigation";

import { routing, type Locale } from "@/i18n/routing";
import { localePath } from "@/lib/locale-path";

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);

/** A page's address in a language; the English homepage is the bare "/" (see `localePath`). */
export const pageHref = (pathname: string, locale: Locale) =>
  pathname === "/"
    ? localePath(locale)
    : getPathname({ href: pathname, locale });
