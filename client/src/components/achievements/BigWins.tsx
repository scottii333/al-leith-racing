import Image, { type StaticImageData } from "next/image";

import { CountryFlag } from "@/components/home/Flags";
import type { RacingCountry } from "@/lib/countries";

export type BigWin = {
  key: string;
  isoDate: string;
  date: string;
  horse: string;
  raceAt: string;
  category: string;
  detail: string;
  country: RacingCountry;
  image: StaticImageData;
  imageAlt: string;
};

/** The featured wins as wide entries: photo on one side, the facts on the other. */
export function BigWins({
  heading,
  intro,
  wins,
}: {
  heading: string;
  intro: string;
  wins: BigWin[];
}) {
  return (
    <section
      aria-labelledby="big-wins"
      className="mx-auto mt-20 max-w-6xl px-4 sm:px-6 lg:mt-28 lg:px-8"
    >
      <div className="grid gap-4 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
        <h2
          id="big-wins"
          className="font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl"
        >
          {heading}
        </h2>
        <p className="max-w-[45ch] text-pretty text-muted-foreground">{intro}</p>
      </div>

      <ol className="mt-10 border-t border-foreground/25">
        {wins.map((win, i) => (
          <li
            key={win.key}
            className="grid gap-6 border-b border-foreground/15 py-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-center md:gap-12"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-navy-900/10">
              <Image
                src={win.image}
                alt={win.imageAlt}
                fill
                sizes="(min-width: 1152px) 440px, (min-width: 768px) 40vw, 100vw"
                placeholder="blur"
                {...(i === 0 ? { fetchPriority: "high" as const, loading: "eager" as const } : {})}
                className="object-cover object-center"
              />
            </div>
            <div>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CountryFlag
                  code={win.country}
                  className="h-3 w-4.5 shrink-0 ring-1 ring-foreground/15"
                />
                {win.category}
              </p>
              <h3 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                {win.horse}
              </h3>
              <p className="mt-2 text-lg text-foreground/85">{win.raceAt}</p>
              <time
                dateTime={win.isoDate}
                className="mt-1 block font-mono text-sm text-muted-foreground tabular-nums"
              >
                {win.date}
              </time>
              <p className="mt-5 max-w-[56ch] text-pretty text-foreground/80">{win.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
