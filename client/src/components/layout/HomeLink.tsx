"use client";

import type { ComponentProps } from "react";

import { Link, usePathname } from "@/i18n/navigation";
import { scrollToTop } from "@/lib/scroll";

/**
 * Link to the homepage. Already being on the homepage means a normal link
 * click does nothing, so it scrolls back to the top instead (smoothly, unless
 * the visitor prefers reduced motion — the page's scroll-behavior handles that).
 */
export function HomeLink(props: Omit<ComponentProps<typeof Link>, "href">) {
  const pathname = usePathname();

  return (
    <Link
      {...props}
      href="/"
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
