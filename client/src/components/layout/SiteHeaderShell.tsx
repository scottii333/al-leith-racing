"use client";

import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

const SCROLL_THRESHOLD = 24;

/** Sticky header: transparent at the top, a floating bar after scrolling. */
export function SiteHeaderShell({ children }: { children: ReactNode }) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > SCROLL_THRESHOLD);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      // Anchored during page changes: only the page content animates.
      style={{ viewTransitionName: "site-header" }}
      className="sticky top-0 z-40 -mb-16 h-16 lg:-mb-20 lg:h-20"
    >
      <div
        data-scrolled={isScrolled}
        className={cn(
          "relative mx-auto text-foreground transition-all duration-300 ease-out",
          isScrolled
            ? "mt-2 h-14 w-[92%] rounded-none border border-primary bg-background/75 shadow-xl shadow-foreground/10 backdrop-blur-xl backdrop-saturate-150 lg:mt-3 lg:h-16 lg:w-[min(72rem,94%)]"
            : "h-full w-full border border-transparent bg-transparent",
        )}
      >
        {children}
      </div>
    </header>
  );
}
