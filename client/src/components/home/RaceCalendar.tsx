import { ExternalLinkIcon } from "lucide-react";

import { Reveal } from "@/components/shared/Reveal";

import { RaceCalendarBoard } from "./RaceCalendarBoard";
import {
  VENUE_STYLES,
  type CalendarEntry,
  type CalendarLabels,
  type VenueKey,
} from "./race-calendar-shared";
import { CalendarChipButton } from "./CalendarChipButton";
import { cn } from "@/lib/utils";

export type ChipEntry = CalendarEntry & {
  weekday: string;
  day: string;
  month: string;
};

export function RaceCalendar({
  eyebrow,
  heading,
  intro,
  cta,
  ctaUrl,
  sampleNote,
  venues,
  entries,
  chips,
  labels,
}: {
  eyebrow: string;
  heading: string;
  intro: string;
  cta: string;
  ctaUrl: string;
  sampleNote: string;
  venues: Record<VenueKey, string>;
  entries: CalendarEntry[];
  chips: ChipEntry[];
  labels: CalendarLabels;
}) {
  return (
    <section className="bg-background py-16 sm:py-20 lg:py-28">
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
          <a
            href={ctaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 border border-primary px-6 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            {cta}
            <ExternalLinkIcon className="size-4" aria-hidden="true" />
            <span className="sr-only">{labels.openInNewTab}</span>
          </a>
        </Reveal>

        <Reveal delay={100} className="mt-10 lg:mt-12">
          <ul className="relative -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
            {chips.map((chip) => (
              <li key={chip.key} className="shrink-0 snap-start">
                <CalendarChipButton
                  comingSoon={labels.comingSoon}
                  className={cn(
                    "block w-44 border border-accent/30 border-s-4 bg-beige-100/50 px-4 py-3 transition-colors hover:border-accent hover:bg-beige-100 dark:bg-navy-900/40 dark:hover:bg-navy-900/70",
                    VENUE_STYLES[chip.venue].border,
                  )}
                >
                  <span className="flex items-center gap-2 font-mono text-[11px] tracking-[0.15em] text-muted-foreground uppercase">
                    <span
                      aria-hidden="true"
                      className={cn("size-2 rounded-full", VENUE_STYLES[chip.venue].dot)}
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
                </CalendarChipButton>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={200} className="mt-8">
          <RaceCalendarBoard entries={entries} venues={venues} labels={labels} />
        </Reveal>

        <p className="mt-10 font-mono text-xs tracking-wide text-muted-foreground">
          {sampleNote}
        </p>
      </div>
    </section>
  );
}
