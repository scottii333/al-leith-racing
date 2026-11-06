"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { CountryFlag } from "@/components/shared/Flags";
import { SiteLink } from "@/components/shared/SiteLink";
import type { Achievement } from "@/lib/achievements";
import { cn } from "@/lib/utils";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function AchievementsRoadmap({
  heading,
  intro,
  viewAllLabel,
  items,
}: {
  heading: string;
  intro: string;
  /** Link to the Achievements page; left out on that page itself. */
  viewAllLabel?: string;
  items: Achievement[];
}) {
  const trackRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);

  // The win at the middle of the screen is the one being read: its photo shows on the left.
  // Each card fades in once it is well into the screen (at once with reduced motion).
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const cards = Array.from(
      track.querySelectorAll<HTMLElement>(":scope > li"),
    );
    const animate = !window.matchMedia(REDUCED_MOTION_QUERY).matches;
    if (animate) {
      cards.forEach((card) => {
        card.dataset.reveal = "hidden";
        card.getBoundingClientRect();
      });
    }

    const update = () => {
      let current = 0;
      cards.forEach((card, i) => {
        const top = card.getBoundingClientRect().top;
        if (top <= window.innerHeight * 0.5) current = i;
        if (animate && top <= window.innerHeight * 0.8) {
          card.dataset.reveal = "shown";
        }
      });
      // At the very bottom of the page the last win counts as read, even if it never reached the middle.
      const doc = document.scrollingElement;
      if (doc && doc.scrollTop + doc.clientHeight >= doc.scrollHeight - 4) {
        current = cards.length - 1;
      }
      setActive(current);
    };

    const frame = requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      cards.forEach((card) => delete card.dataset.reveal);
    };
  }, []);

  return (
    <div>
      <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {heading}
          </h2>
          <p className="mt-3 max-w-xl text-base text-muted-foreground">
            {intro}
          </p>
        </div>
        {viewAllLabel && (
          <SiteLink
            href="/achievements"
            className="inline-flex h-11 shrink-0 items-center justify-center border border-primary px-6 text-sm font-semibold text-primary keep-light dark:bg-beige-50 dark:hover:bg-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            {viewAllLabel}
          </SiteLink>
        )}
      </div>

      <div className="mt-12 lg:mt-16 lg:grid lg:grid-cols-[30rem_1fr] lg:items-start lg:gap-16">
        <div className="hidden lg:sticky lg:top-28 lg:block">
          <div className="relative aspect-4/5 max-h-[calc(100svh-9rem)] w-full overflow-hidden bg-navy-900/10">
            {items.map((item, i) => (
              <Image
                key={item.key}
                src={item.image}
                alt={item.imageAlt}
                fill
                sizes="480px"
                placeholder="blur"
                aria-hidden={i !== active}
                style={{ objectPosition: item.imagePosition }}
                className={cn(
                  "object-cover motion-safe:transition-opacity motion-safe:duration-700",
                  i === active ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
          </div>
        </div>

        <ol ref={trackRef}>
          {items.map((item, i) => (
            <li
              key={item.key}
              className="group/reveal relative pb-14 last:pb-0 sm:pb-16 motion-safe:transition-[opacity,translate] motion-safe:duration-1000 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] data-[reveal=hidden]:translate-y-12 data-[reveal=hidden]:opacity-0"
            >
              <div
                className={cn(
                  "relative border bg-beige-100/50 p-6 transition-[opacity,scale,border-color] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[reveal=hidden]/reveal:scale-[0.96] group-data-[reveal=hidden]/reveal:opacity-0 before:pointer-events-none before:absolute before:inset-1.5 before:border before:border-accent/20 sm:p-8 keep-light dark:bg-beige-100",
                  i === active ? "border-accent" : "border-accent/40",
                )}
              >
                <div className="transition-[opacity,translate] delay-300 duration-1000 ease-out group-data-[reveal=hidden]/reveal:translate-y-4 group-data-[reveal=hidden]/reveal:opacity-0 motion-reduce:transition-none">
                  <div className="relative mb-6 aspect-video overflow-hidden bg-navy-900/10 lg:hidden">
                    <Image
                      src={item.image}
                      alt={item.imageAlt}
                      fill
                      sizes="85vw"
                      placeholder="blur"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <CountryFlag
                        code={item.country}
                        className="h-3 w-4.5 shrink-0 ring-1 ring-foreground/10"
                      />
                      <span className="font-sans text-xs font-semibold tracking-[0.15em] text-accent uppercase">
                        {item.category}
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className="font-serif text-lg text-accent/70 italic"
                    >
                      No. {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                    {item.horse}
                  </h3>
                  <p className="mt-1.5 font-serif text-base text-muted-foreground italic">
                    {item.race} · {item.venue}
                  </p>
                  <p className="mt-4 max-w-xl text-sm text-pretty text-foreground/80">
                    {item.detail}
                  </p>
                  <p className="mt-6 flex items-center gap-3 font-mono text-xs tracking-wide text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className="h-px flex-1 bg-accent/30"
                    />
                    <time dateTime={item.isoDate}>{item.date}</time>
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
