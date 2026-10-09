"use client";

import { useEffect, useRef, useState } from "react";

import { CountryFlag } from "@/components/shared/Flags";
import { CountUp } from "@/components/shared/CountUp";
import type { StableCountry } from "@/lib/countries";
import { cn } from "@/lib/utils";

export type CountryColumn = {
  country: StableCountry;
  name: string;
  horses: number;
  /** "+" when the horse count is a minimum (Libya's "over 50"). */
  horsesSuffix?: string;
  stables: number;
  /** Left out where no wins are on record (Libya). */
  wins?: number;
  /** Already joined for the page language ("A, B, and C"). */
  trainers?: string;
  courses?: string;
  /** Each stable in this country, with its horse count already worded. */
  stableList?: { key: string; trainers: string; count: string }[];
  /** A short line in place of the lists, for a country without them (Libya). */
  note?: string;
};

/**
 * Two columns: the country being read stays pinned on the left (flag, name and
 * its numbers, which count up), while the details of each country scroll past
 * on the right. Phones get one column with the numbers inside each country.
 */
export function AboutCountries({
  heading,
  intro,
  labels,
  columns,
}: {
  heading: string;
  intro: string;
  labels: {
    horses: string;
    stables: string;
    wins: string;
    trainers: string;
    courses: string;
    stableList: string;
  };
  columns: CountryColumn[];
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const blocks = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>(":scope > article") ?? [],
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            setActive(blocks.indexOf(entry.target as HTMLElement));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    blocks.forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, []);

  const stats = (column: CountryColumn) =>
    (
      [
        [labels.horses, column.horses, column.horsesSuffix],
        [labels.stables, column.stables, undefined],
        [labels.wins, column.wins, undefined],
      ] as const
    )
      .filter(([, value]) => value !== undefined)
      .map(([label, value, suffix]) => (
        <div key={label} className="flex flex-col">
          <dt className="order-2 mt-1 text-sm text-muted-foreground">
            {label}
          </dt>
          <dd className="font-serif text-5xl font-semibold tracking-tight text-foreground tabular-nums">
            <CountUp value={value!} suffix={suffix} />
          </dd>
        </div>
      ));

  return (
    <section
      aria-labelledby="about-countries"
      className="mx-auto mt-24 max-w-6xl px-4 sm:px-6 lg:mt-32 lg:px-8"
    >
      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2
            id="about-countries"
            className="font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl"
          >
            {heading}
          </h2>
          <p className="mt-4 max-w-[40ch] text-pretty text-muted-foreground">
            {intro}
          </p>

          {/* The pinned panel: one per country, cross-fading as you scroll. */}
          <div
            aria-hidden="true"
            className="relative mt-12 hidden min-h-64 lg:block"
          >
            {columns.map((column, i) => (
              <div
                key={column.country}
                className={cn(
                  "absolute inset-0 border-t-2 border-accent pt-8 motion-safe:transition-[opacity,translate] motion-safe:duration-700",
                  i === active
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-3 opacity-0",
                )}
              >
                <p className="flex items-center gap-4 font-serif text-4xl font-semibold text-foreground">
                  <CountryFlag
                    code={column.country}
                    className="h-8 w-12 shrink-0 ring-1 ring-foreground/15"
                  />
                  {column.name}
                </p>
                {i === active && (
                  <dl className="mt-8 grid grid-cols-3 gap-6">
                    {stats(column)}
                  </dl>
                )}
              </div>
            ))}
          </div>
        </div>

        <div
          ref={listRef}
          className="mt-10 border-t border-foreground/20 lg:mt-0 lg:border-t-0"
        >
          {columns.map((column, i) => (
            <article
              key={column.country}
              className={cn(
                "border-b border-foreground/15 py-10 lg:flex lg:min-h-[70svh] lg:flex-col lg:justify-center lg:border-b-0 lg:border-s-2 lg:py-16 lg:ps-10 lg:transition-colors lg:duration-500",
                i === active ? "lg:border-accent" : "lg:border-foreground/10",
              )}
            >
              <h3 className="flex items-center gap-3 font-serif text-3xl font-semibold text-foreground">
                <CountryFlag
                  code={column.country}
                  className="h-5 w-7.5 shrink-0 ring-1 ring-foreground/15"
                />
                {column.name}
              </h3>

              {/* On wide screens the pinned panel shows these, so here they are for screen readers only. */}
              <dl className="mt-7 grid grid-cols-3 gap-4 lg:sr-only">
                {stats(column)}
              </dl>

              {column.note && (
                <p className="mt-8 max-w-[48ch] text-lg text-pretty text-foreground">
                  {column.note}
                </p>
              )}
              {!column.note && (
                <dl className="mt-8 space-y-6">
                  {column.trainers && (
                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {labels.trainers}
                      </dt>
                      <dd className="mt-1 text-lg text-pretty text-foreground">
                        {column.trainers}
                      </dd>
                    </div>
                  )}
                  {column.courses && (
                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {labels.courses}
                      </dt>
                      <dd className="mt-1 text-lg text-pretty text-foreground">
                        {column.courses}
                      </dd>
                    </div>
                  )}
                  {column.stableList?.length ? (
                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {labels.stableList}
                      </dt>
                      <dd className="mt-2">
                        <ul>
                          {column.stableList.map((stable) => (
                            <li
                              key={stable.key}
                              className="flex items-baseline justify-between gap-4 border-b border-foreground/10 py-2 text-foreground"
                            >
                              <span>{stable.trainers}</span>
                              <span className="shrink-0 text-sm text-muted-foreground">
                                {stable.count}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
