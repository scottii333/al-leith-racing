import { CountryFlag } from "@/components/home/Flags";
import type { RacingCountry } from "@/lib/countries";

export type CountryColumn = {
  country: RacingCountry;
  name: string;
  horses: string;
  stables: string;
  wins: string;
  /** Already joined for the page language ("A, B and C"). */
  trainers: string;
  courses: string;
};

export function AboutCountries({
  heading,
  intro,
  labels,
  columns,
}: {
  heading: string;
  intro: string;
  labels: { horses: string; stables: string; wins: string; trainers: string; courses: string };
  columns: CountryColumn[];
}) {
  return (
    <section
      aria-labelledby="about-countries"
      className="mx-auto mt-24 max-w-6xl px-4 sm:px-6 lg:mt-32 lg:px-8"
    >
      <div className="grid gap-4 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
        <h2
          id="about-countries"
          className="font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl"
        >
          {heading}
        </h2>
        <p className="max-w-[45ch] text-pretty text-muted-foreground">{intro}</p>
      </div>

      <div className="mt-10 grid border-t border-foreground/20 md:grid-cols-3 md:divide-x md:divide-foreground/15 rtl:md:divide-x-reverse">
        {columns.map((column) => (
          <article
            key={column.country}
            className="border-b border-foreground/15 py-8 md:border-b-0 md:px-8 md:first:ps-0 md:last:pe-0"
          >
            <h3 className="flex items-center gap-3 font-serif text-2xl font-semibold text-foreground">
              <CountryFlag
                code={column.country}
                className="h-4 w-6 shrink-0 ring-1 ring-foreground/15"
              />
              {column.name}
            </h3>

            <dl className="mt-7 grid grid-cols-3 gap-4">
              {(
                [
                  [labels.horses, column.horses],
                  [labels.stables, column.stables],
                  [labels.wins, column.wins],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex flex-col">
                  <dt className="order-2 mt-1 text-sm text-muted-foreground">{label}</dt>
                  <dd className="font-serif text-4xl font-semibold tracking-tight text-foreground tabular-nums">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            <dl className="mt-7 space-y-4 border-t border-foreground/10 pt-5 text-sm">
              <div>
                <dt className="text-muted-foreground">{labels.trainers}</dt>
                <dd className="mt-1 text-pretty text-foreground">
                  {column.trainers}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{labels.courses}</dt>
                <dd className="mt-1 text-pretty text-foreground">
                  {column.courses}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
