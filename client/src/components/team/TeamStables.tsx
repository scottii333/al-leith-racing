import Image, { type StaticImageData } from "next/image";

import { CountryFlag } from "@/components/home/Flags";
import type { RacingCountry } from "@/lib/countries";

export type StablePerson = {
  key: string;
  name: string;
  role: string;
  bio: string;
  image?: StaticImageData;
  alt?: string;
};

export type Stable = {
  key: string;
  people: StablePerson[];
  count: string;
  horses: { name: string; origin?: string }[];
};

export type StableCountry = { country: RacingCountry; name: string; stables: Stable[] };

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((word) => /^\p{Lu}/u.test(word))
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join(" ");
}

/**
 * The team by country. Each stable shows its trainer(s) — portrait, name,
 * role and a one-line note — then every horse it trains for Al Leith Racing.
 */
export function TeamStables({
  countries,
  labels,
}: {
  countries: StableCountry[];
  labels: { horses: string; photoSoon: string };
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      {countries.map((country) => (
        <section
          key={country.country}
          aria-labelledby={`country-${country.country}`}
          className="mt-20 lg:mt-28"
        >
          <h2
            id={`country-${country.country}`}
            className="flex items-center gap-4 font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl"
          >
            <CountryFlag
              code={country.country}
              className="h-6 w-9 shrink-0 ring-1 ring-foreground/15"
            />
            {country.name}
          </h2>

          <div className="mt-8 border-t border-foreground/25">
            {country.stables.map((stable) => (
              <article
                key={stable.key}
                aria-labelledby={`stable-${stable.key}`}
                className="grid gap-8 border-b border-foreground/15 py-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16"
              >
                <div className="space-y-8">
                  {stable.people.map((person, i) => (
                    <div
                      key={person.key}
                      id={person.key}
                      className="grid scroll-mt-32 grid-cols-[6rem_1fr] gap-5 sm:grid-cols-[7.5rem_1fr] sm:gap-6"
                    >
                      <div className="relative aspect-4/5 overflow-hidden bg-navy-800">
                        {person.image ? (
                          <Image
                            src={person.image}
                            alt={person.alt ?? ""}
                            fill
                            sizes="120px"
                            placeholder="blur"
                            className="object-cover object-center"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="flex size-full items-center justify-center font-serif text-3xl text-beige-100 italic"
                          >
                            {initials(person.name)}
                          </div>
                        )}
                      </div>
                      <div>
                        <h3
                          id={i === 0 ? `stable-${stable.key}` : undefined}
                          className="font-serif text-2xl font-semibold text-foreground"
                        >
                          {person.name}
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">{person.role}</p>
                        <p className="mt-3 max-w-[48ch] text-pretty text-foreground/80">
                          {person.bio}
                        </p>
                        {!person.image && (
                          <p className="mt-2 text-xs text-muted-foreground">{labels.photoSoon}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <p className="flex items-baseline justify-between border-b border-foreground/25 pb-2 text-sm">
                    <span className="font-semibold text-foreground">{labels.horses}</span>
                    <span className="text-muted-foreground">{stable.count}</span>
                  </p>
                  <ul className="sm:columns-2 sm:gap-x-8">
                    {stable.horses.map((horse) => (
                      <li
                        key={horse.name}
                        className="flex break-inside-avoid items-baseline justify-between gap-4 border-b border-foreground/10 py-2 text-[0.95rem] text-foreground"
                      >
                        <span>{horse.name}</span>
                        {horse.origin && (
                          <span className="font-mono text-xs text-muted-foreground">
                            {horse.origin}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
