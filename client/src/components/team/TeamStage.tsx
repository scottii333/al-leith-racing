"use client";

import Image, { type StaticImageData } from "next/image";
import { Fragment, useEffect, useRef, useState } from "react";

import { CountryFlag } from "@/components/shared/Flags";
import { Reveal } from "@/components/shared/Reveal";
import type { RacingCountry, StableCountry } from "@/lib/countries";
import crest from "../../../public/leith-logo.png";
import { cn } from "@/lib/utils";

export type StagePerson = {
  key: string;
  name: string;
  role: string;
  bio: string;
  image?: StaticImageData;
  alt?: string;
};

export type StageStable = {
  key: string;
  country: RacingCountry;
  countryName: string;
  /** The country's heading shows above its first stable. */
  countryHeading?: { title: string; summary: string };
  people: StagePerson[];
  count: string;
  horses: { name: string; origin?: string }[];
};

export type StageCountry = {
  country: StableCountry;
  name: string;
  summary: string;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((word) => /^\p{Lu}/u.test(word))
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join(" ");
}

function Portrait({ person, sizes }: { person: StagePerson; sizes: string }) {
  return person.image ? (
    <Image
      src={person.image}
      alt={person.alt ?? ""}
      fill
      sizes={sizes}
      placeholder="blur"
      className="object-cover object-center"
    />
  ) : (
    // No portrait yet: the person's initials over the crest, never a "coming soon" note.
    <div
      aria-hidden="true"
      className="flex size-full flex-col items-center justify-center gap-3 bg-navy-900 text-beige-100"
    >
      <span className="font-serif text-4xl italic">
        {initials(person.name)}
      </span>
      <span className="flex size-9 items-center justify-center bg-beige-50 p-1">
        <Image
          src={crest}
          alt=""
          sizes="36px"
          className="size-full object-contain"
        />
      </span>
    </div>
  );
}

/** Jump links to each country; the one being read is marked. */
function CountryNav({
  countries,
  current,
  label,
  className,
  compact = false,
}: {
  countries: StageCountry[];
  current: StableCountry;
  label: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <nav aria-label={label} className={className}>
      <ul className={cn(compact ? "flex gap-2 overflow-x-auto" : "space-y-1")}>
        {countries.map((country) => {
          const active = country.country === current;
          return (
            <li key={country.country} className="shrink-0">
              <a
                href={`#country-${country.country}`}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex items-center gap-2.5 transition-colors duration-300",
                  compact
                    ? cn(
                        "h-10 border px-3 text-sm whitespace-nowrap",
                        active
                          ? "border-foreground bg-foreground text-background"
                          : "border-foreground/20 text-foreground hover:border-foreground/50 hover:bg-foreground/[0.05]",
                      )
                    : cn(
                        "border-s-2 py-1.5 ps-3.5 pe-2",
                        active
                          ? "border-accent bg-foreground/[0.07] text-foreground"
                          : "border-foreground/10 text-muted-foreground hover:border-foreground/30 hover:bg-foreground/[0.05] hover:text-foreground",
                      ),
                )}
              >
                <CountryFlag
                  code={country.country}
                  className="h-3 w-4.5 shrink-0 ring-1 ring-foreground/15"
                />
                <span>
                  <span
                    className={cn(
                      "block",
                      !compact &&
                        "font-serif text-base leading-tight font-semibold",
                    )}
                  >
                    {country.name}
                  </span>
                  {!compact && (
                    <span className="block text-xs">{country.summary}</span>
                  )}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The team as a stage. On wide screens a pinned column holds the country
 * navigation and a small portrait of the stable being read (it cross-fades as
 * you scroll); beside it every stable is listed, the one in the middle of the
 * screen lit and the rest dimmed. Phones get a pinned country bar and each
 * portrait inline.
 */
export function TeamStage({
  stables,
  countries,
  home,
  labels,
}: {
  stables: StageStable[];
  countries: StageCountry[];
  /** The home stable in Libya: shown first as its own band, with no trainer list yet. */
  home?: StageCountry & { note: string };
  labels: {
    horses: string;
    of: string;
    index: string;
    number: string;
    horse: string;
    origin: string;
  };
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const entries = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("[data-stable]") ?? [],
    );
    const observer = new IntersectionObserver(
      (seen) => {
        for (const entry of seen) {
          if (entry.isIntersecting)
            setActive(entries.indexOf(entry.target as HTMLElement));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    entries.forEach((entry) => observer.observe(entry));
    return () => observer.disconnect();
  }, []);

  const current = stables[active];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:grid lg:grid-cols-[23rem_minmax(0,1fr)] lg:gap-20 lg:px-8">
      {/* Pinned column: country navigation, then the small portrait of the stable being read. */}
      <div className="hidden lg:block">
        <div className="keep-light sticky top-28 border border-accent/40 bg-beige-100/50 p-5 before:pointer-events-none before:absolute before:inset-1.5 before:border before:border-accent/20 dark:bg-beige-100">
          <CountryNav
            countries={countries}
            current={current.country}
            label={labels.index}
          />

          <div
            aria-hidden="true"
            className="mt-8 border-t border-foreground/10 pt-6"
          >
            <div className="relative aspect-square w-full overflow-hidden bg-navy-900">
              {stables.map((stable, i) => (
                <div
                  key={stable.key}
                  className={cn(
                    "absolute inset-0 grid gap-px motion-safe:transition-opacity motion-safe:duration-700",
                    stable.people.length > 1 && "grid-cols-2",
                    i === active ? "opacity-100" : "opacity-0",
                  )}
                >
                  {stable.people.map((person) => (
                    <div key={person.key} className="relative">
                      <Portrait
                        person={person}
                        sizes={stable.people.length > 1 ? "168px" : "336px"}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-center justify-between gap-4 text-sm text-muted-foreground">
              <span className="truncate">
                {current.people.map((person) => person.name).join(" & ")}
              </span>
              <span className="shrink-0 font-mono tabular-nums">
                {String(active + 1).padStart(2, "0")} {labels.of}{" "}
                {String(stables.length).padStart(2, "0")}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div>
        {/* Phones: the country bar stays pinned under the header. */}
        <div className="sticky top-16 z-20 -mx-4 border-b border-foreground/10 bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
          <CountryNav
            countries={countries}
            current={current.country}
            label={labels.index}
            compact
          />
        </div>

        {home && (
          <div
            id={`country-${home.country}`}
            className="mt-8 scroll-mt-40 lg:mt-0 lg:scroll-mt-28"
          >
            <div className="keep-light flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-primary px-5 py-5 text-primary-foreground sm:px-8 dark:bg-beige-50 dark:text-navy-900">
              <h2 className="flex items-center gap-4 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
                <CountryFlag
                  code={home.country}
                  className="h-5 w-7.5 shrink-0 ring-1 ring-primary-foreground/30 dark:ring-navy-900/20"
                />
                {home.name}
              </h2>
              <p className="text-sm text-primary-foreground/80 dark:text-navy-600">
                {home.summary}
              </p>
            </div>
            <p className="keep-light relative mt-6 border border-accent/40 bg-beige-100/50 p-6 font-serif text-lg text-pretty text-foreground before:pointer-events-none before:absolute before:inset-1.5 before:border before:border-accent/20 sm:p-8 dark:bg-beige-100">
              {home.note}
            </p>
          </div>
        )}

        <div ref={listRef}>
          {stables.map((stable, i) => (
            <Fragment key={stable.key}>
              {stable.countryHeading && (
                <div
                  id={`country-${stable.country}`}
                  className={cn(
                    "keep-light flex scroll-mt-40 flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-primary px-5 py-5 text-primary-foreground sm:px-8 lg:scroll-mt-28 dark:bg-beige-50 dark:text-navy-900",
                    i > 0 || home ? "mt-20" : "mt-8 lg:mt-0",
                  )}
                >
                  <h2 className="flex items-center gap-4 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
                    <CountryFlag
                      code={stable.country}
                      className="h-5 w-7.5 shrink-0 ring-1 ring-primary-foreground/30 dark:ring-navy-900/20"
                    />
                    {stable.countryHeading.title}
                  </h2>
                  <p className="text-sm text-primary-foreground/80 dark:text-navy-600">
                    {stable.countryHeading.summary}
                  </p>
                </div>
              )}

              {/* Like the homepage Featured Wins: the card waits until it is well into the screen, then rises and fades in, its frame settling from 96% and its text a beat later. */}
              <Reveal className="group/reveal mt-6" margin="0px 0px -35% 0px">
                {/* The same card as the Achievements roadmap. */}
                <article
                  data-stable
                  aria-labelledby={`stable-${stable.key}`}
                  className={cn(
                    "keep-light relative border bg-beige-100/50 p-6 before:pointer-events-none before:absolute before:inset-1.5 before:border before:border-accent/20 sm:p-8 dark:bg-beige-100 motion-safe:transition-[opacity,scale,border-color] motion-safe:duration-1000 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[reveal=hidden]/reveal:scale-[0.96] group-data-[reveal=hidden]/reveal:opacity-0",
                    i === active ? "border-accent" : "border-accent/40",
                  )}
                >
                  <div className="relative transition-[opacity,translate] delay-300 duration-1000 ease-out group-data-[reveal=hidden]/reveal:translate-y-4 group-data-[reveal=hidden]/reveal:opacity-0 motion-reduce:transition-none">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <CountryFlag
                          code={stable.country}
                          className="h-3 w-4.5 shrink-0 ring-1 ring-foreground/10"
                        />
                        <span className="font-sans text-xs font-semibold tracking-[0.15em] text-accent uppercase">
                          {stable.people[0].role}
                        </span>
                      </div>
                      <span
                        aria-hidden="true"
                        className="font-serif text-lg text-accent/70 italic"
                      >
                        No. {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>

                    {stable.people.map((person, p) => (
                      <div
                        key={person.key}
                        id={person.key}
                        className={cn(
                          "mt-5 grid scroll-mt-40 grid-cols-[40%_minmax(0,1fr)] items-start gap-5 sm:gap-6 lg:block lg:scroll-mt-28",
                          p > 0 && "border-t border-accent/20 pt-6",
                        )}
                      >
                        {/* Phones: the portrait sits in the first column, beside the name. */}
                        <div className="relative aspect-4/5 overflow-hidden bg-navy-900 lg:hidden">
                          <Portrait person={person} sizes="40vw" />
                        </div>
                        <div>
                          <h3
                            id={p === 0 ? `stable-${stable.key}` : undefined}
                            className="font-serif text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
                          >
                            {person.name}
                          </h3>
                          <p className="mt-4 max-w-xl text-sm text-pretty text-foreground/80 sm:text-base">
                            {person.bio}
                          </p>
                        </div>
                      </div>
                    ))}

                    <div className="mt-6 border border-accent/20">
                      <p className="bg-accent/5 px-4 py-2.5 text-sm font-semibold text-foreground">
                        {labels.horses}
                      </p>
                      <table className="w-full">
                        <caption className="sr-only">
                          {labels.horses}, {stable.count}
                        </caption>
                        <thead className="border-y border-accent/20 text-xs text-muted-foreground">
                          <tr>
                            <th
                              scope="col"
                              className="w-14 px-4 py-2 text-start font-medium"
                            >
                              {labels.number}
                            </th>
                            <th
                              scope="col"
                              className="px-4 py-2 text-start font-medium"
                            >
                              {labels.horse}
                            </th>
                            <th
                              scope="col"
                              className="px-4 py-2 text-end font-medium"
                            >
                              {labels.origin}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {stable.horses.map((horse, n) => (
                            <tr
                              key={horse.name}
                              className="group/row border-b border-foreground/5 transition-colors duration-200 last:border-0 hover:bg-beige-50 dark:hover:bg-accent/10"
                            >
                              <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground tabular-nums transition-colors group-hover/row:text-navy-600">
                                {String(n + 1).padStart(2, "0")}
                              </td>
                              <td className="px-4 py-2.5 font-serif text-lg text-foreground transition-colors group-hover/row:text-navy-900">
                                {horse.name}
                              </td>
                              <td className="px-4 py-2.5 text-end font-mono text-xs text-muted-foreground transition-colors group-hover/row:text-navy-600">
                                {horse.origin ?? "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Like the date line on the Achievements cards. */}
                    <p className="mt-6 flex items-center gap-3 font-mono text-xs tracking-wide text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className="h-px flex-1 bg-accent/30"
                      />
                      <span>{stable.count}</span>
                    </p>
                  </div>
                </article>
              </Reveal>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
