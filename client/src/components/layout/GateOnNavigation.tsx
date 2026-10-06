"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useEffect, useLayoutEffect, useRef } from "react";

import { usePathname } from "@/i18n/navigation";
import { LIVE_ROUTES } from "@/lib/live-routes";
import {
  closeGateThen,
  coverThenOpen,
  gateIsBusy,
  openGate,
} from "@/lib/starting-gate";

/**
 * Plays the starting gate on every move to another page: the gate closes
 * first, the page changes behind it, then the gate opens on the new page.
 * Covers menu and footer links, buttons and search results (every link to
 * another built page) and the browser's back button. A full page load plays
 * it too (see `StartingGateReveal`); jumping to a spot on the same page, a
 * "coming soon" link, a new tab and a language switch stay as they are.
 */
export function GateOnNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const previous = useRef(pathname);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(
        "a[href]",
      );
      if (
        !link ||
        (link.target && link.target !== "_self") ||
        link.hasAttribute("download")
      ) {
        return;
      }
      const url = new URL(link.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        url.pathname === window.location.pathname
      ) {
        return;
      }
      // Only links within this language to a page that is built.
      const [, linkLocale, ...rest] = url.pathname.split("/");
      const route = "/" + rest.join("/").replace(/\/$/, "");
      if (linkLocale !== locale || !LIVE_ROUTES.includes(route)) return;

      event.preventDefault();
      if (gateIsBusy()) return;
      closeGateThen(() => router.push(url.pathname + url.search + url.hash));
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [locale, router]);

  // Layout effect: the gate is already covering, or covers in the same frame.
  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (gateIsBusy()) openGate();
    else coverThenOpen();
  }, [pathname]);

  return null;
}
