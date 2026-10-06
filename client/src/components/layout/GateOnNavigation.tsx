"use client";

import { useLayoutEffect, useRef } from "react";

import { usePathname } from "@/i18n/navigation";

/**
 * Plays the starting gate again on every move to another page (menu and
 * footer links, buttons, search results). A full page load already plays it
 * (see `StartingGateReveal`); this covers navigations that don't reload.
 * Jumping to a spot on the same page doesn't count, so it stays quiet.
 */
export function GateOnNavigation() {
  const pathname = usePathname();
  const previous = useRef(pathname);

  // Layout effect: the gate closes in the same frame the new page appears.
  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;

    const gate = document.getElementById("starting-gate");
    if (!gate) return;
    // The first-visit script hides a repeat gate with display:none.
    gate.style.display = "";
    void gate.offsetWidth;
    for (const element of [gate, ...gate.querySelectorAll("*")]) {
      for (const animation of element.getAnimations()) {
        animation.currentTime = 0;
        animation.play();
      }
    }
  }, [pathname]);

  return null;
}
