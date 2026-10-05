"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const ARROW =
  "keep-light inline-flex size-11 cursor-pointer items-center justify-center border border-primary text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-primary dark:bg-beige-50 dark:hover:bg-primary dark:disabled:hover:bg-beige-50";

/**
 * A single sideways-scrolling row (never wraps, so the team can keep growing).
 * Cards snap into place; a thin progress line and two arrow buttons show and
 * control where you are. Client component: it needs scroll position and
 * button clicks. Works mirrored in Arabic (right-to-left).
 */
export function TeamRail({
  labels,
  children,
}: {
  labels: { region: string; previous: string; next: string };
  children: React.ReactNode;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ start: 0, size: 1, atStart: true, atEnd: true });

  const measure = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    // In right-to-left, browsers report scrollLeft as 0 → negative; use the distance.
    const offset = Math.abs(el.scrollLeft);
    const max = el.scrollWidth - el.clientWidth;
    setState({
      start: offset / el.scrollWidth,
      size: el.clientWidth / el.scrollWidth,
      atStart: offset < 2,
      atEnd: offset > max - 2,
    });
  }, []);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  const scroll = (direction: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const card = el.querySelector("li");
    const gap = parseFloat(getComputedStyle(card?.parentElement ?? el).columnGap) || 0;
    const step = (card?.getBoundingClientRect().width ?? el.clientWidth * 0.8) + gap;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({
      left: direction * step * (rtl ? -1 : 1),
      behavior: window.matchMedia(REDUCED_MOTION_QUERY).matches ? "auto" : "smooth",
    });
  };

  return (
    <div className="mt-10 lg:mt-12">
      <div className="mb-5 flex items-center gap-6">
        <div aria-hidden="true" className="relative h-px flex-1 bg-foreground/20">
          <span
            className="absolute -top-px h-0.5 bg-accent transition-[inset-inline-start] duration-150"
            style={{
              insetInlineStart: `${state.start * 100}%`,
              width: `${state.size * 100}%`,
            }}
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label={labels.previous}
            disabled={state.atStart}
            onClick={() => scroll(-1)}
            className={ARROW}
          >
            <ChevronLeftIcon className="size-5 rtl:rotate-180" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={labels.next}
            disabled={state.atEnd}
            onClick={() => scroll(1)}
            className={ARROW}
          >
            <ChevronRightIcon className="size-5 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={rail}
        role="region"
        aria-label={labels.region}
        tabIndex={0}
        onScroll={measure}
        className="-mx-4 snap-x snap-mandatory overflow-x-auto scroll-px-4 px-4 pb-4 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        <ul className="flex w-max gap-5">{children}</ul>
      </div>
    </div>
  );
}
