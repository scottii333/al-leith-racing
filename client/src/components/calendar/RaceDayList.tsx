import { CountryFlag } from "@/components/shared/Flags";
import { Reveal } from "@/components/shared/Reveal";
import { SiteLink } from "@/components/shared/SiteLink";
import type { RaceDay } from "@/lib/race-days";

export type RaceMonth = {
  month: string;
  /** "October" */
  name: string;
  year: string;
  /** "1 win" */
  count: string;
  days: RaceDay[];
};

/**
 * "Previous events": a racecard for each month that had a win. On a computer the
 * month's name stays pinned on the left while its race days scroll past on
 * the right; a thin line draws down beside them as they come into view.
 */
export function RaceDayList({
  heading,
  months,
  labels,
  reportLabel,
}: {
  heading: string;
  months: RaceMonth[];
  labels: { won: string; report: string };
  /** Accessible name for each "Race report" link. */
  reportLabel: (day: RaceDay) => string;
}) {
  return (
    <section
      aria-labelledby="days-heading"
      className="mx-auto mt-24 max-w-6xl px-4 sm:px-6 lg:mt-32 lg:px-8"
    >
      <h2
        id="days-heading"
        className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
      >
        {heading}
      </h2>

      {months.map((month) => (
        <section
          key={month.month}
          id={`month-${month.month}`}
          aria-labelledby={`month-${month.month}-heading`}
          className="mt-12 grid scroll-mt-28 gap-6 border-t border-foreground/20 pt-8 lg:grid-cols-[15rem_1fr] lg:gap-16 lg:pt-10"
        >
          <div className="self-start lg:sticky lg:top-28">
            <h3
              id={`month-${month.month}-heading`}
              className="font-serif text-4xl font-semibold tracking-tight text-foreground lg:text-5xl"
            >
              {month.name}
            </h3>
            <p className="mt-1 flex items-baseline gap-3">
              <span className="font-serif text-xl text-accent italic">
                {month.year}
              </span>
              <span className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
                {month.count}
              </span>
            </p>
          </div>

          <Reveal className="group/reveal relative">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 start-0 w-px origin-top bg-accent/50 motion-safe:transition-[scale] motion-safe:duration-[1400ms] motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[reveal=hidden]/reveal:scale-y-0"
            />
            <ol>
              {month.days.map((day, i) => (
                <li
                  key={day.key}
                  id={`day-${day.key}`}
                  style={{ transitionDelay: `${150 + i * 120}ms` }}
                  className="group/day relative grid scroll-mt-28 grid-cols-[4rem_1fr] gap-x-5 gap-y-4 border-b border-foreground/10 py-7 ps-6 transition-colors last:border-b-0 hover:bg-foreground/[0.03] motion-safe:transition-[opacity,translate,background-color] motion-safe:duration-700 group-data-[reveal=hidden]/reveal:translate-x-4 group-data-[reveal=hidden]/reveal:opacity-0 target:bg-accent/[0.06] sm:grid-cols-[5rem_1fr_auto] sm:ps-8 rtl:group-data-[reveal=hidden]/reveal:-translate-x-4"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-9 -start-[5px] size-2.5 rotate-45 border border-accent bg-background transition-colors group-hover/day:bg-accent"
                  />
                  <time dateTime={day.isoDate} className="block">
                    <span className="block font-serif text-5xl leading-none font-semibold text-foreground tabular-nums">
                      {day.day}
                    </span>
                    <span className="mt-1.5 block font-mono text-xs tracking-[0.15em] text-muted-foreground uppercase">
                      {day.weekday}
                    </span>
                  </time>
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-sans text-xs font-semibold tracking-[0.15em] text-accent uppercase">
                      <CountryFlag
                        code={day.country}
                        className="h-3 w-4.5 shrink-0 ring-1 ring-foreground/10"
                      />
                      {day.venue}
                    </p>
                    <h4 className="mt-2 font-serif text-2xl leading-snug font-semibold tracking-tight text-foreground">
                      {day.race}
                    </h4>
                    <p className="mt-1 text-sm text-foreground/80">
                      <span className="font-semibold">{day.horse}</span>
                      <span aria-hidden="true" className="mx-2 text-accent/60">
                        /
                      </span>
                      {day.category}
                    </p>
                  </div>
                  <div className="col-start-2 flex items-center gap-5 sm:col-start-3 sm:flex-col sm:items-end sm:justify-between">
                    <span className="inline-block -rotate-3 border-2 border-accent px-3 py-0.5 font-serif text-base text-accent italic transition-transform duration-500 group-hover/day:rotate-0">
                      {labels.won}
                    </span>
                    <SiteLink
                      href={`/news#report-${day.key}`}
                      aria-label={reportLabel(day)}
                      className="text-sm font-semibold text-primary underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent dark:text-beige-100"
                    >
                      {labels.report}
                    </SiteLink>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>
      ))}
    </section>
  );
}
