"use client";

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { RACE_DAY_INFO_URL } from "@/lib/race-day-info";
import { cn } from "@/lib/utils";

import {
  VENUE_STYLES,
  type CalendarEntry,
  type CalendarLabels,
  type VenueKey,
} from "./venue-styles";

const monthKey = (date: string) => date.slice(0, 7);
const dayNumber = (date: string) => Number(date.slice(8, 10));

/**
 * The upcoming race days: a strip of date cards, the month's race days with
 * each day's races, and a month grid. Picking a date card or a day in the
 * grid opens its month and highlights that race day in the list, or, with
 * `oneDayAtATime`, shows only that race day.
 */
export function RaceCalendarBoard({
  entries,
  venues,
  labels,
  oneDayAtATime = false,
}: {
  entries: CalendarEntry[];
  venues: Record<VenueKey, string>;
  labels: CalendarLabels;
  oneDayAtATime?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("calendar.labels");
  const months = [...new Set(entries.map((entry) => monthKey(entry.date)))];
  const [monthIndex, setMonthIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  // The race day to bring into view once its month is showing.
  const pendingScroll = useRef<string | null>(null);

  useEffect(() => {
    const key = pendingScroll.current;
    if (!key) return;
    pendingScroll.current = null;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    document.getElementById(`calendar-run-${key}`)?.scrollIntoView({
      block: "nearest",
      behavior: reduced ? "auto" : "smooth",
    });
  }, [selected, monthIndex]);

  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">{labels.noRuns}</p>;
  }

  const choose = (entry: CalendarEntry) => {
    pendingScroll.current = entry.key;
    setMonthIndex(months.indexOf(monthKey(entry.date)));
    setSelected(entry.key);
  };

  const month = months[monthIndex];
  const [year, monthNumber] = month.split("-").map(Number);
  const inMonth = entries.filter((entry) => monthKey(entry.date) === month);
  const byDay = new Map(inMonth.map((entry) => [dayNumber(entry.date), entry]));
  // One day at a time keeps the page short: the picked day, else the month's first.
  const shownKey = inMonth.some((entry) => entry.key === selected)
    ? selected
    : (inMonth[0]?.key ?? null);
  const active = oneDayAtATime ? shownKey : selected;
  const shown = oneDayAtATime
    ? inMonth.filter((entry) => entry.key === shownKey)
    : inMonth;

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
    <div>
      <ul className="relative -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
        {entries.map((entry) => (
          <li key={entry.key} className="shrink-0 snap-start">
            <button
              type="button"
              aria-pressed={active === entry.key}
              onClick={() => choose(entry)}
              className={cn(
                "block w-44 cursor-pointer border border-s-4 border-accent/30 bg-beige-100/50 px-4 py-3 text-start transition-colors keep-light hover:border-accent hover:bg-beige-100 aria-pressed:border-accent aria-pressed:bg-accent/10 dark:bg-beige-100 dark:hover:bg-beige-200 dark:aria-pressed:bg-beige-200",
                VENUE_STYLES[entry.venue].border,
              )}
            >
              <span className="flex items-center gap-2 font-mono text-[11px] tracking-[0.15em] text-muted-foreground uppercase">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    VENUE_STYLES[entry.venue].dot,
                  )}
                />
                <span className="truncate">{venues[entry.venue]}</span>
              </span>
              <span className="mt-1.5 block font-serif text-lg font-semibold text-foreground tabular-nums">
                {entry.weekday} {entry.day} {entry.month}
              </span>
              <span className="mt-2 inline-block border border-accent/40 px-2 py-0.5 font-mono text-[10px] tracking-[0.15em] text-accent uppercase">
                {entry.headline}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-8 grid gap-8 lg:grid-cols-[7fr_5fr] lg:items-start">
        <div className="border border-accent/40 bg-beige-100/50 keep-light dark:bg-beige-100">
          <div className="flex items-center justify-between bg-navy-900 px-6 py-4 font-mono text-xs tracking-[0.2em] text-beige-100 uppercase">
            <span>{monthTitle}</span>
            <span className="text-beige-100/70">
              {t("raceDays", { count: inMonth.length })}
            </span>
          </div>
          {inMonth.length === 0 ? (
            <p className="px-6 py-10 text-sm text-muted-foreground">
              {labels.noRuns}
            </p>
          ) : (
            <ol>
              {shown.map((entry) => (
                <li
                  key={entry.key}
                  data-selected={!oneDayAtATime && selected === entry.key}
                  className="border-t border-accent/25 transition-colors first:border-t-0 data-[selected=true]:bg-accent/10"
                >
                  <article
                    id={`calendar-run-${entry.key}`}
                    aria-labelledby={`calendar-run-${entry.key}-title`}
                    className="flex scroll-mt-28 items-start gap-4 px-4 py-5 sm:gap-6 sm:px-6"
                  >
                    <time
                      dateTime={entry.date}
                      className="flex w-16 shrink-0 flex-col items-center border border-accent/40 py-2 text-center"
                    >
                      <span className="font-serif text-2xl leading-none font-semibold text-foreground tabular-nums">
                        {entry.day}
                      </span>
                      <span className="mt-1 font-mono text-[11px] tracking-[0.15em] text-accent uppercase">
                        {entry.weekday}
                      </span>
                    </time>
                    <div className="min-w-0 flex-1">
                      <h3
                        id={`calendar-run-${entry.key}-title`}
                        className="flex items-center gap-2 font-serif text-xl font-semibold tracking-tight text-foreground"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-2.5 shrink-0 rounded-full",
                            VENUE_STYLES[entry.venue].dot,
                          )}
                        />
                        {entry.venueName}
                      </h3>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {entry.longDate}
                      </p>
                      <p className="mt-4 font-mono text-[10px] tracking-[0.18em] text-accent uppercase">
                        <a
                          href={RACE_DAY_INFO_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
                        >
                          {labels.raceday}
                          <ExternalLinkIcon
                            className="size-3 rtl:-scale-x-100"
                            aria-hidden="true"
                          />
                        </a>
                      </p>
                      <ul className="mt-2 divide-y divide-accent/15 border-y border-accent/15">
                        {entry.races.map((race) => (
                          <li key={race.key} className="py-2.5">
                            <p
                              className={cn(
                                "font-serif text-base text-foreground",
                                race.feature && "font-semibold",
                              )}
                            >
                              {race.title}
                            </p>
                            <p className="mt-0.5 text-xs text-pretty text-muted-foreground sm:text-sm">
                              {race.details}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                </li>
              ))}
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
                  aria-pressed={active === entry.key}
                  onClick={() => choose(entry)}
                  className={cn(
                    "mx-auto flex size-10 cursor-pointer items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-transform hover:scale-110 aria-pressed:outline-[3px] aria-pressed:outline-offset-2 aria-pressed:outline-accent",
                    style.dot,
                    style.onDot,
                  )}
                >
                  {label}
                  <span className="sr-only">
                    {" "}
                    — {venues[entry.venue]},{" "}
                    {t("races", { count: entry.races.length })}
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
    </div>
  );
}
