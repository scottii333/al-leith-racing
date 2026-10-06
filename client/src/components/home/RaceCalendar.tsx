import { Reveal } from "@/components/shared/Reveal";

import { RaceCalendarBoard } from "./RaceCalendarBoard";
import {
  VENUE_STYLES,
  type CalendarEntry,
  type CalendarLabels,
  type ChipEntry,
  type VenueKey,
} from "./race-calendar-shared";
import { ComingSoonButton } from "@/components/shared/ComingSoonButton";
import { SiteLink } from "@/components/shared/SiteLink";
import { cn } from "@/lib/utils";

export function RaceCalendar({
  eyebrow,
  heading,
  intro,
  cta,
  venues,
  entries,
  chips,
  labels,
  className,
}: {
  eyebrow: string;
  heading: string;
  intro: string;
  /** The "View race calendar" button — left out on the Calendar page itself. */
  cta?: string;
  venues: Record<VenueKey, string>;
  entries: CalendarEntry[];
  chips: ChipEntry[];
  labels: CalendarLabels;
  className?: string;
}) {
  return (
    <section
      className={cn("bg-background py-16 sm:py-20 lg:py-28", className)}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="font-serif text-lg text-accent italic">{eyebrow}</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {heading}
            </h2>
            <p className="mt-3 max-w-xl text-base text-muted-foreground">
              {intro}
            </p>
          </div>
          {cta && (
            <SiteLink
              href="/calendar"
              className="inline-flex h-11 shrink-0 items-center justify-center border border-primary px-6 text-sm font-semibold text-primary keep-light dark:bg-beige-50 dark:hover:bg-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              {cta}
            </SiteLink>
          )}
        </Reveal>

        <Reveal delay={100} className="mt-10 lg:mt-12">
          <ul className="relative -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
            {chips.map((chip) => (
              <li key={chip.key} className="shrink-0 snap-start">
                <ComingSoonButton
                  comingSoon={labels.comingSoon}
                  className={cn(
                    "block w-44 border border-accent/30 border-s-4 bg-beige-100/50 px-4 py-3 transition-colors hover:border-accent hover:bg-beige-100 keep-light dark:bg-beige-100 dark:hover:bg-beige-200",
                    VENUE_STYLES[chip.venue].border,
                  )}
                >
                  <span className="flex items-center gap-2 font-mono text-[11px] tracking-[0.15em] text-muted-foreground uppercase">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2 rounded-full",
                        VENUE_STYLES[chip.venue].dot,
                      )}
                    />
                    {venues[chip.venue]}
                  </span>
                  <span className="mt-1.5 block font-serif text-lg font-semibold tabular-nums text-foreground">
                    {chip.weekday} {chip.day} {chip.month}
                  </span>
                  <span className="mt-2 inline-block border border-accent/40 px-2 py-0.5 font-mono text-[10px] tracking-[0.15em] text-accent uppercase">
                    {chip.kind === "race" ? labels.race : labels.trial}
                  </span>
                  <span className="sr-only"> — {chip.title}</span>
                </ComingSoonButton>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={200} className="mt-8">
          <RaceCalendarBoard
            entries={entries}
            venues={venues}
            labels={labels}
          />
        </Reveal>
      </div>
    </section>
  );
}
