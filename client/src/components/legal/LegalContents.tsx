"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/** How far down the screen a section's top must be to count as "being read". */
const READING_LINE = 0.3;

/**
 * The list of sections beside a legal page. It follows the visitor: the
 * section being read is highlighted — in old-money red on the light page, and
 * in old-money white on the dark page, text and soft background alike.
 */
export function LegalContents({
  title,
  items,
}: {
  title: string;
  items: { id: string; title: string }[];
}) {
  const [active, setActive] = useState(items[0]?.id);
  // After a click, keep the chosen entry highlighted while the page scrolls there
  // (near the end of a page it may not reach the top of the screen).
  const chosenUntil = useRef(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (performance.now() < chosenUntil.current) return;
      const line = window.innerHeight * READING_LINE;
      let current = items[0]?.id;
      for (const item of items) {
        const top = document
          .getElementById(item.id)
          ?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = item.id;
      }
      // The last sections can be too short to reach the line: at the very end, the last one counts.
      const doc = document.scrollingElement;
      if (doc && doc.scrollTop + doc.clientHeight >= doc.scrollHeight - 4) {
        current = items[items.length - 1]?.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items]);

  return (
    <nav aria-label={title} className="lg:sticky lg:top-28 lg:self-start">
      <p className="font-mono text-[11px] tracking-[0.15em] text-accent uppercase">
        {title}
      </p>
      <ol className="mt-3 flex flex-col border-y border-foreground/10 text-sm">
        {items.map((item, i) => {
          const isActive = item.id === active;
          return (
            <li
              key={item.id}
              className="border-b border-foreground/10 last:border-b-0"
            >
              <a
                href={`#${item.id}`}
                aria-current={isActive ? "location" : undefined}
                onClick={() => {
                  chosenUntil.current = performance.now() + 1200;
                  setActive(item.id);
                }}
                className={cn(
                  "flex gap-3 border-s-2 px-3 py-2.5 transition-[color,background-color,border-color] duration-300 ease-out",
                  isActive
                    ? "border-accent bg-accent/10 font-medium text-accent dark:border-beige-50 dark:bg-beige-50/10 dark:text-beige-50"
                    : "border-transparent text-foreground/80 hover:text-accent dark:hover:text-beige-50",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "font-mono text-xs tabular-nums",
                    isActive ? "text-current" : "text-muted-foreground",
                  )}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                {item.title}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
