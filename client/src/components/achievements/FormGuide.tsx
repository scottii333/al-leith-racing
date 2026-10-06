import { CountryFlag } from "@/components/home/Flags";
import type { RacingCountry } from "@/lib/countries";

export type FormGuideRow = {
  key: string;
  isoDate: string;
  date: string;
  horse: string;
  /** "Race, Venue" with the page language's comma. */
  raceAt: string;
  category: string;
  detail: string;
  country: RacingCountry;
};

/**
 * Every confirmed win laid out like a racecard's form guide: the finishing
 * position (always 1) set large, then the date, horse, race and the note.
 */
export function FormGuide({
  heading,
  intro,
  positionLabel,
  rows,
}: {
  heading: string;
  intro: string;
  positionLabel: string;
  rows: FormGuideRow[];
}) {
  return (
    <section
      aria-labelledby="form-guide"
      className="bg-navy-950 py-20 text-beige-50 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
          <h2
            id="form-guide"
            className="font-serif text-4xl font-semibold tracking-tight text-beige-50 sm:text-5xl"
          >
            {heading}
          </h2>
          <p className="max-w-[50ch] text-pretty text-beige-100/80">{intro}</p>
        </div>

        <ol className="mt-12 border-t border-beige-50/25">
          {rows.map((row) => (
            <li
              key={row.key}
              className="grid grid-cols-[3.5rem_1fr] gap-x-5 border-b border-beige-50/15 py-7 sm:grid-cols-[5rem_9rem_1fr] sm:gap-x-8 lg:grid-cols-[6rem_10rem_1fr_14rem]"
            >
              <p className="row-span-3 font-serif text-6xl leading-[0.8] font-semibold text-beige-50 sm:row-span-2 sm:text-7xl lg:row-span-1">
                <span aria-hidden="true">1</span>
                <span className="sr-only">{positionLabel}</span>
              </p>
              <time
                dateTime={row.isoDate}
                className="font-mono text-sm text-beige-100/70 tabular-nums sm:pt-2"
              >
                {row.date}
              </time>
              <div className="mt-2 sm:col-start-3 sm:row-start-1 sm:mt-0 lg:col-start-3">
                <h3 className="font-serif text-2xl font-semibold text-beige-50">
                  {row.horse}
                </h3>
                <p className="mt-1 text-beige-100/90">
                  {row.raceAt}
                </p>
                <p className="mt-3 max-w-[62ch] text-sm text-pretty text-beige-100/70">
                  {row.detail}
                </p>
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-beige-100/80 sm:col-start-3 lg:col-start-4 lg:row-start-1 lg:mt-0 lg:justify-end lg:pt-2">
                <CountryFlag
                  code={row.country}
                  className="h-3 w-4.5 shrink-0 ring-1 ring-beige-50/25"
                />
                {row.category}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
