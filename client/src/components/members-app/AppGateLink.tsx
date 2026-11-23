"use client";

import type { MouseEvent, ReactNode } from "react";

import { replayStartingGate } from "@/components/layout/StartingGateReveal";
import { closeGateThen } from "@/lib/starting-gate";

/**
 * A link that leaves the page behind the starting gate, like the website's
 * page changes: the gate closes, then the new address loads and opens it.
 * Opening in a new tab (Cmd/Ctrl-click, middle click) is left as normal.
 */
export function AppGateLink({
  href,
  className,
  children,
  hrefLang,
  lang,
}: {
  href: string;
  className: string;
  children: ReactNode;
  hrefLang?: string;
  lang?: string;
}) {
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    closeGateThen(() => {
      // The page that loads next plays the gate opening, even if it was seen before.
      replayStartingGate();
      window.location.assign(href);
    });
  };

  return (
    <a
      href={href}
      hrefLang={hrefLang}
      lang={lang}
      onClick={onClick}
      className={className}
    >
      {children}
    </a>
  );
}
