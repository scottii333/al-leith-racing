import { Reveal } from "@/components/shared/Reveal";
import type { RacingCountry } from "@/lib/countries";
import type { SeasonMonth } from "@/lib/race-days";
import { cn } from "@/lib/utils";

/** Each country's mark colour on the strip (and in its key). */
export const COUNTRY_MARKS: Record<RacingCountry, string> = {
  uae: "bg-navy-600 dark:bg-beige-100",
  uk: "bg-olive-500 dark:bg-olive-300",
  france: "bg-accent dark:bg-red-400",
};

/**
 * "The season at a glance": one column per month, like a form-figures strip,
 * with a diamond for every win stacked from the baseline. Months with wins
 * jump to that month's race days. The marks pop in, month by month, as the
 * strip scrolls into view.
 */
export function SeasonStrip({
  heading,
  intro,
  countries,
  months,
}: {
  heading: string;
  intro: string;
  countries: { code: RacingCountry; name: string }[];
  months: (SeasonMonth & { ariaLabel: string })[];
}) {
  const tallest = Math.max(...months.map((month) => month.days.length), 1);

  return (
    <section
      aria-labelledby="season-heading"
      className="mx-auto mt-20 max-w-6xl px-4 sm:px-6 lg:mt-28 lg:px-8"
    >
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h2
            id="season-heading"
            className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
          >
            {heading}
          </h2>
          <p className="mt-3 max-w-xl text-base text-muted-foreground">
            {intro}
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-foreground/80">
          {countries.map(({ code, name }) => (
            <li key={code} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cn("size-2.5 rotate-45", COUNTRY_MARKS[code])}
              />
              {name}
            </li>
          ))}
        </ul>
      </div>

      <Reveal className="group/reveal mt-10">
        <ol className="-mx-4 flex overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {months.map((month, m) => {
            const marks = (
              <>
                <span
                  className="flex flex-col-reverse items-center gap-2 pb-3"
                  style={{ height: `${tallest * 1.25 + 1.5}rem` }}
                >
                  {month.days.map((day, d) => (
                    <span
                      key={day.key}
                      aria-hidden="true"
                      style={{ transitionDelay: `${300 + m * 70 + d * 110}ms` }}
                      className={cn(
                        "size-3 rotate-45 motion-safe:transition-[scale,opacity] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.34,1.56,0.64,1)] group-data-[reveal=hidden]/reveal:scale-0 group-data-[reveal=hidden]/reveal:opacity-0 sm:size-3.5",
                        COUNTRY_MARKS[day.country],
                      )}
                    />
                  ))}
                </span>
                <span className="block border-t border-foreground/25 pt-2 text-center font-mono text-[11px] tracking-wide text-muted-foreground uppercase">
                  {month.label}
                  <span className="block text-[10px] text-muted-foreground/70">
                    {month.year}
                  </span>
                </span>
              </>
            );
            return (
              <li key={month.month} className="min-w-12 flex-1">
                {month.days.length > 0 ? (
                  <a
                    href={`#month-${month.month}`}
                    aria-label={month.ariaLabel}
                    className="block px-1 pt-2 transition-colors hover:bg-foreground/5 focus-visible:bg-foreground/5"
                  >
                    {marks}
                  </a>
                ) : (
                  <div
                    role="img"
                    aria-label={month.ariaLabel}
                    className="px-1 pt-2"
                  >
                    {marks}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </Reveal>
    </section>
  );
}
