"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
/** How far the mouse must move before a press becomes a drag (so clicks still work). */
const DRAG_THRESHOLD = 6;

const ARROW =
  "keep-light inline-flex size-11 cursor-pointer items-center justify-center border border-primary text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-primary dark:bg-beige-50 dark:hover:bg-primary dark:disabled:hover:bg-beige-50";

const reducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;

/**
 * A single sideways-scrolling row (never wraps, so the team can keep growing).
 * Swipe or trackpad on touch devices, click-and-drag with a mouse (with a
 * gentle glide on release), arrow buttons, or the keyboard. A thin progress
 * line follows the scroll exactly. Works mirrored in Arabic (right-to-left).
 */
export function TeamRail({
  labels,
  children,
}: {
  labels: { region: string; previous: string; next: string };
  children: React.ReactNode;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const drag = useRef<{
    startX: number;
    startLeft: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    dragging: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const [state, setState] = useState({ start: 0, size: 1, atStart: true, atEnd: true });

  const measure = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    // In right-to-left, browsers report scrollLeft as 0 → negative; use the distance.
    const offset = Math.abs(el.scrollLeft);
    const max = el.scrollWidth - el.clientWidth;
    const next = {
      start: offset / el.scrollWidth,
      size: el.clientWidth / el.scrollWidth,
      atStart: offset < 2,
      atEnd: offset > max - 2,
    };
    setState((prev) =>
      prev.start === next.start &&
      prev.size === next.size &&
      prev.atStart === next.atStart &&
      prev.atEnd === next.atEnd
        ? prev
        : next,
    );
  }, []);

  // At most one measurement per frame, however fast scroll events arrive.
  const scheduleMeasure = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(measure);
  }, [measure]);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [measure, scheduleMeasure]);

  const scroll = (direction: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const card = el.querySelector("li");
    const gap = parseFloat(getComputedStyle(card?.parentElement ?? el).columnGap) || 0;
    const step = (card?.getBoundingClientRect().width ?? el.clientWidth * 0.8) + gap;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({
      left: direction * step * (rtl ? -1 : 1),
      behavior: reducedMotion() ? "auto" : "smooth",
    });
  };

  // --- Mouse drag (touch and trackpads already scroll natively) ---
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = rail.current;
    if (!el || event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = {
      startX: event.clientX,
      startLeft: el.scrollLeft,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      dragging: false,
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = rail.current;
    const d = drag.current;
    if (!el || !d) return;
    const dx = event.clientX - d.startX;
    if (!d.dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      d.dragging = true;
      el.setPointerCapture(event.pointerId);
      // Free movement while dragging: no snapping, no smoothing of each step.
      el.style.scrollSnapType = "none";
      el.style.scrollBehavior = "auto";
    }
    const dt = Math.max(event.timeStamp - d.lastTime, 1);
    d.velocity = (event.clientX - d.lastX) / dt; // px per ms
    d.lastX = event.clientX;
    d.lastTime = event.timeStamp;
    el.scrollLeft = d.startLeft - dx;
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = rail.current;
    const d = drag.current;
    drag.current = null;
    if (!el || !d?.dragging) return;
    el.releasePointerCapture(event.pointerId);
    suppressClick.current = true; // the release isn't a click on a card
    const restore = () => {
      el.style.scrollSnapType = "";
      el.style.scrollBehavior = "";
    };
    // Keep gliding a little in the direction of the throw, then settle.
    const glide = -d.velocity * 280;
    if (!reducedMotion() && Math.abs(glide) > 20) {
      el.scrollBy({ left: glide, behavior: "smooth" });
      window.setTimeout(restore, 450);
    } else {
      restore();
    }
  };

  return (
    <div className="mt-10 lg:mt-12">
      <div className="mb-5 flex items-center gap-6">
        <div aria-hidden="true" className="relative h-px flex-1 bg-foreground/20">
          <span
            className="absolute -top-px h-0.5 bg-accent"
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
        onScroll={scheduleMeasure}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(event) => {
          if (!suppressClick.current) return;
          suppressClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        onDragStart={(event) => event.preventDefault()}
        className="-mx-4 snap-x snap-proximity overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-4 select-none [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:scroll-smooth sm:mx-0 sm:scroll-px-0 sm:px-0 md:cursor-grab md:active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
      >
        <ul className="flex w-max gap-5">{children}</ul>
      </div>
    </div>
  );
}
