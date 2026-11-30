"use client";

import NextLink from "next/link";
import { useLocale } from "next-intl";
import type { ComponentProps } from "react";

import { usePathname } from "@/i18n/navigation";
import { localePath } from "@/lib/locale-path";
import { scrollToTop } from "@/lib/scroll";

/**
 * Link to the homepage, straight to its own address ("/" in English, "/ar" in
 * Arabic) rather than one that redirects. Already being on the homepage means
 * a normal link click does nothing, so it scrolls back to the top instead.
 */
export function HomeLink(props: Omit<ComponentProps<typeof NextLink>, "href">) {
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <NextLink
      {...props}
      href={localePath(locale)}
      onClick={(event) => {
        props.onClick?.(event);
        if (pathname === "/" && !event.defaultPrevented) {
          event.preventDefault();
          scrollToTop();
        }
      }}
    />
  );
}
