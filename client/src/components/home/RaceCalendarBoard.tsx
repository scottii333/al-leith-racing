"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useLocale } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

import {
  VENUE_STYLES,
  type CalendarEntry,
  type CalendarLabels,
  type VenueKey,
} from "./race-calendar-shared";

const monthKey = (iso: string) => iso.slice(0, 7);
const dayNumber = (iso: string) => Number(iso.slice(8, 10));

export function RaceCalendarBoard({
  entries,
  venues,
  labels,
}: {
  entries: CalendarEntry[];
  venues: Record<VenueKey, string>;
  labels: CalendarLabels;
}) {
  const locale = useLocale();
  const months = [...new Set(entries.map((entry) => monthKey(entry.iso)))];
  const [monthIndex, setMonthIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const month = months[monthIndex];
  const [year, monthNumber] = month.split("-").map(Number);

  const inMonth = entries.filter((entry) => monthKey(entry.iso) === month);
  const byDay = new Map(inMonth.map((entry) => [dayNumber(entry.iso), entry]));

  const utc = (options: Intl.DateTimeFormatOptions, date: Date) =>
    new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(
      date,
    );
  const monthTitle = utc(
    { month: "long", year: "numeric" },
    new Date(Date.UTC(year, monthNumber - 1, 1)),
  );
  const weekdayInitials = Array.from({ length: 7 }, (_, i) =>
    utc({ weekday: "narrow" }, new Date(Date.UTC(2023, 0, 1 + i))),
  );
  const leadingBlanks = new Date(
    Date.UTC(year, monthNumber - 1, 1),
  ).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const numberFormat = new Intl.NumberFormat(locale);

  return (
    <div className="grid gap-8 lg:grid-cols-[7fr_5fr] lg:items-start">
      <div className="border border-accent/40 bg-beige-100/50 keep-light dark:bg-beige-100">
        <div className="flex items-center justify-between bg-navy-900 px-6 py-4 font-mono text-xs tracking-[0.2em] text-beige-100 uppercase">
          <span>{monthTitle}</span>
          <span className="text-beige-100/70">
            {numberFormat.format(inMonth.length)} {labels.meetings}
          </span>
        </div>
        {inMonth.length === 0 ? (
          <p className="px-6 py-10 text-sm text-muted-foreground">
            {labels.noRuns}
          </p>
        ) : (
          <ol>
            {inMonth.map((entry) => {
              const date = new Date(entry.iso);
              return (
                <li
                  key={entry.key}
                  data-selected={selected === entry.key}
                  className="border-t border-accent/25 transition-colors first:border-t-0 data-[selected=true]:bg-accent/10"
                >
                  <article
                    id={`calendar-run-${entry.key}`}
                    className="flex items-center gap-4 px-4 py-5 transition-colors hover:bg-beige-100 sm:gap-6 sm:px-6 dark:hover:bg-beige-200"
                  >
                    <time
                      dateTime={entry.iso}
                      className="flex w-16 shrink-0 flex-col items-center border border-accent/40 py-2 text-center"
                    >
                      <span className="font-serif text-2xl leading-none font-semibold tabular-nums text-foreground">
                        {utc({ day: "numeric" }, date)}
                      </span>
                      <span className="mt-1 font-mono text-[11px] tracking-[0.15em] text-accent uppercase">
                        {utc({ weekday: "short" }, date)}
                      </span>
                    </time>
                    <div className="min-w-0 flex-1">
                      <h3 className="flex items-center gap-2 font-serif text-xl font-semibold tracking-tight text-foreground">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-2.5 shrink-0 rounded-full",
                            VENUE_STYLES[entry.venue].dot,
                          )}
                        />
                        {venues[entry.venue]}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {entry.kind === "race" ? labels.race : labels.trial} ·{" "}
                        {entry.title} · {entry.horse}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toast(labels.comingSoon)}
                      className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 bg-primary px-4 font-mono text-[11px] font-semibold tracking-[0.15em] text-primary-foreground uppercase transition-colors hover:bg-primary/90 sm:px-5"
                    >
                      {labels.raceCard}
                      <span className="sr-only">
                        — {venues[entry.venue]}, {entry.title}
                      </span>
                    </button>
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="border border-accent/40 bg-beige-100/50 p-6 keep-light dark:bg-beige-100">
        <h3 className="text-center font-serif text-xl font-semibold tracking-[0.12em] text-foreground uppercase">
          {labels.seasonCalendar}
        </h3>
        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setMonthIndex((i) => i - 1);
              setSelected(null);
            }}
            disabled={monthIndex === 0}
            aria-label={labels.previousMonth}
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-accent/40 text-foreground transition-colors hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-35 rtl:rotate-180"
          >
            <ChevronLeftIcon className="size-5" aria-hidden="true" />
          </button>
          <p
            className="font-serif text-lg font-semibold text-foreground"
            aria-live="polite"
          >
            {monthTitle}
          </p>
          <button
            type="button"
            onClick={() => {
              setMonthIndex((i) => i + 1);
              setSelected(null);
            }}
            disabled={monthIndex === months.length - 1}
            aria-label={labels.nextMonth}
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-accent/40 text-foreground transition-colors hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-35 rtl:rotate-180"
          >
            <ChevronRightIcon className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-y-1 text-center">
          {weekdayInitials.map((initial, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="pb-2 font-mono text-xs font-semibold text-muted-foreground"
            >
              {initial}
            </span>
          ))}
          {Array.from({ length: leadingBlanks }, (_, i) => (
            <span key={`blank-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            const entry = byDay.get(day);
            const label = numberFormat.format(day);
            if (!entry) {
              return (
                <span
                  key={day}
                  className="flex h-10 items-center justify-center text-sm text-foreground/70 tabular-nums"
                >
                  {label}
                </span>
              );
            }
            const style = VENUE_STYLES[entry.venue];
            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected === entry.key}
                onClick={() => {
                  setSelected(entry.key);
                  document
                    .getElementById(`calendar-run-${entry.key}`)
                    ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
                }}
                className={cn(
                  "mx-auto flex size-10 cursor-pointer items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-transform hover:scale-110 aria-pressed:outline-[3px] aria-pressed:outline-offset-2 aria-pressed:outline-accent",
                  entry.kind === "race"
                    ? cn(style.dot, style.onDot)
                    : cn("text-foreground ring-2 ring-inset", style.ring),
                )}
              >
                {label}
                <span className="sr-only">
                  {" "}
                  — {venues[entry.venue]}, {entry.title}
                </span>
              </button>
            );
          })}
        </div>

        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-accent/25 pt-5 text-sm text-foreground/80">
          {(Object.keys(venues) as VenueKey[]).map((venue) => (
            <li key={venue} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cn("size-3 rounded-full", VENUE_STYLES[venue].dot)}
              />
              {venues[venue]}
            </li>
          ))}
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 rounded-full bg-foreground"
            />
            {labels.legendRace}
          </li>
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 rounded-full ring-2 ring-foreground ring-inset"
            />
            {labels.legendTrial}
          </li>
        </ul>
      </div>
    </div>
  );
}
