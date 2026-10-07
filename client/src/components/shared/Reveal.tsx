"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function Reveal({
  children,
  className,
  delay = 0,
  margin = "0px 0px -12% 0px",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** How far into the screen the block must come before it appears (IntersectionObserver rootMargin). */
  margin?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

    // Already on screen when the page opens (the top of the page): leave it as
    // painted. Hiding it now would blank text the visitor can already read and
    // fade it back in a second later, which also delays the page's largest paint.
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) return;

    el.dataset.reveal = "hidden";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
          el.dataset.reveal = "shown";
          observer.disconnect();
        }
      },
      { rootMargin: margin },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      delete el.dataset.reveal;
    };
  }, [margin]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        "motion-safe:transition-[opacity,translate] motion-safe:duration-1000 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] data-[reveal=hidden]:translate-y-10 data-[reveal=hidden]:opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
