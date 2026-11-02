"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { CountryFlag } from "@/components/shared/Flags";
import { Reveal } from "@/components/shared/Reveal";
import type { RaceDay } from "@/lib/race-days";
import { cn } from "@/lib/utils";

export type IndexedReport = RaceDay & { headline: string; number: string };

/** How far down the screen a report's top must be to count as "being read". */
const READING_LINE = 0.5;

/**
 * "All race reports": an editorial index of headlines. The report being read
 * follows the scroll (pointing at another one changes nothing); on a computer
 * it is highlighted, clicking a report glides it to the middle of the screen,
 * and a photo pinned beside the list cross-fades to it. On a phone each report
 * carries its own small photo.
 */
export function NewsIndex({
  heading,
  intro,
  category,
  reports,
}: {
  heading: string;
  intro: string;
  category: string;
  reports: IndexedReport[];
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  // After a click, keep the chosen report highlighted while the page glides to it.
  const chosenUntil = useRef(0);

  // The last report whose top has passed the middle of the screen is the one being read.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (performance.now() < chosenUntil.current) return;
      const items = listRef.current?.querySelectorAll(":scope > li") ?? [];
      const line = window.innerHeight * READING_LINE;
      let current = 0;
      items.forEach((item, i) => {
        if (item.getBoundingClientRect().top <= line) current = i;
      });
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
  }, []);

  // On a computer, clicking a report glides it to the middle of the screen and highlights it.
  const choose = (i: number, event: React.MouseEvent<HTMLElement>) => {
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    // Selecting text to copy it is not a click on the report.
    if (window.getSelection()?.toString()) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // The click's time is on the same clock as performance.now().
    chosenUntil.current = event.timeStamp + 1200;
    setActive(i);
    event.currentTarget.scrollIntoView({
      block: "center",
      behavior: reduced ? "auto" : "smooth",
    });
  };

  return (
    <section
      aria-labelledby="index-heading"
      className="mx-auto mt-24 max-w-6xl px-4 sm:px-6 lg:mt-32 lg:px-8"
    >
      <div className="border-t border-foreground/20 pt-8">
        <h2
          id="index-heading"
          className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
        >
          {heading}
        </h2>
        <p className="mt-3 text-base text-muted-foreground">{intro}</p>
      </div>

      <div className="mt-10 lg:grid lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-16">
        <ol ref={listRef}>
          {reports.map((report, i) => (
            <li
              key={report.key}
              onClick={(event) => choose(i, event)}
              className="lg:cursor-pointer"
            >
              <Reveal margin="0px 0px -8% 0px">
                <article
                  id={`report-${report.key}`}
                  aria-current={i === active ? "true" : undefined}
                  aria-labelledby={`report-${report.key}-heading`}
                  className={cn(
                    "group relative grid scroll-mt-28 grid-cols-[2.5rem_1fr] gap-x-4 border-b border-foreground/10 py-8 ps-4 transition-colors duration-500 before:absolute before:inset-y-0 before:start-0 before:w-0.5 before:origin-top before:bg-accent before:transition-[scale] before:duration-500 target:bg-accent/[0.06] sm:grid-cols-[3.5rem_1fr_7rem] sm:gap-x-6 lg:grid-cols-[3.5rem_1fr] lg:pe-4",
                    i === active
                      ? "before:scale-y-100 lg:bg-accent/10 dark:lg:bg-accent/15"
                      : "before:scale-y-0",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="font-serif text-2xl text-accent/70 italic tabular-nums"
                  >
                    {report.number}
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tracking-[0.15em] text-muted-foreground uppercase">
                      <span className="font-sans font-semibold text-accent">
                        {category}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-px w-6 bg-accent/40"
                      />
                      <time dateTime={report.isoDate}>{report.date}</time>
                    </p>
                    <h3
                      id={`report-${report.key}-heading`}
                      className={cn(
                        "mt-3 font-serif text-2xl leading-snug font-semibold tracking-tight transition-colors duration-300 sm:text-3xl",
                        i === active
                          ? "text-foreground lg:text-accent dark:lg:text-beige-50"
                          : "text-foreground",
                      )}
                    >
                      {report.headline}
                    </h3>
                    <p className="mt-2 flex items-center gap-2 font-serif text-base text-muted-foreground italic">
                      <CountryFlag
                        code={report.country}
                        className="h-3 w-4.5 shrink-0 ring-1 ring-foreground/10"
                      />
                      {report.race} · {report.category}
                    </p>
                    <p className="mt-3 max-w-[60ch] text-sm text-pretty text-foreground/80 sm:text-base">
                      {report.detail}
                    </p>
                  </div>
                  <div className="relative col-start-2 mt-5 aspect-video overflow-hidden bg-navy-900/10 sm:col-start-3 sm:row-start-1 sm:mt-0 sm:aspect-square lg:hidden">
                    <Image
                      src={report.newsImage}
                      alt={report.newsImageAlt}
                      fill
                      sizes="(min-width: 640px) 112px, 80vw"
                      placeholder="blur"
                      className="object-cover"
                    />
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ol>

        <div aria-hidden="true" className="hidden lg:sticky lg:top-28 lg:block">
          <div className="relative">
            <span className="absolute inset-0 translate-x-3 translate-y-3 border border-accent/60 rtl:-translate-x-3" />
            <div className="relative aspect-4/5 overflow-hidden bg-navy-900/10">
              {reports.map((report, i) => (
                <Image
                  key={report.key}
                  src={report.newsImage}
                  alt=""
                  fill
                  sizes="352px"
                  placeholder="blur"
                  className={cn(
                    "object-cover motion-safe:transition-[opacity,scale] motion-safe:duration-700",
                    i === active
                      ? "scale-100 opacity-100"
                      : "scale-105 opacity-0",
                  )}
                />
              ))}
            </div>
          </div>
          <p className="mt-6 font-mono text-xs tracking-wide text-muted-foreground">
            {reports[active]?.number} / {reports[reports.length - 1]?.number}
          </p>
        </div>
      </div>
    </section>
  );
}
