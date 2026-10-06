import { getFormatter, getTranslations } from "next-intl/server";

export type VenueKey = "meydan" | "jebelali" | "abudhabi" | "alain" | "sharjah";
export type RunKind = "race" | "trial";

export type CalendarEntry = {
  key: string;
  iso: string;
  venue: VenueKey;
  kind: RunKind;
  title: string;
  horse: string;
};

/** A run as a small date card: "Sat 24 Oct". */
export type ChipEntry = CalendarEntry & {
  weekday: string;
  day: string;
  month: string;
};

export type CalendarLabels = {
  openInNewTab: string;
  comingSoon: string;
  raceCard: string;
  race: string;
  trial: string;
  seasonCalendar: string;
  previousMonth: string;
  nextMonth: string;
  meetings: string;
  noRuns: string;
  legendRace: string;
  legendTrial: string;
};

// Sample fixtures, soonest first — replace with the real calendar.
const CALENDAR_ENTRIES = [
  {
    key: "trial1",
    iso: "2026-10-14T05:30:00Z",
    venue: "meydan",
    kind: "trial",
  },
  {
    key: "yechance",
    iso: "2026-10-24T14:35:00Z",
    venue: "alain",
    kind: "race",
  },
  {
    key: "trial2",
    iso: "2026-11-04T05:30:00Z",
    venue: "jebelali",
    kind: "trial",
  },
  {
    key: "vercors",
    iso: "2026-11-20T15:00:00Z",
    venue: "meydan",
    kind: "race",
  },
  {
    key: "thunder",
    iso: "2026-12-05T14:30:00Z",
    venue: "jebelali",
    kind: "race",
  },
  {
    key: "trial3",
    iso: "2026-12-17T05:30:00Z",
    venue: "abudhabi",
    kind: "trial",
  },
  { key: "mile", iso: "2027-01-16T15:10:00Z", venue: "abudhabi", kind: "race" },
  {
    key: "sprint",
    iso: "2027-01-28T14:45:00Z",
    venue: "sharjah",
    kind: "race",
  },
] as const satisfies readonly {
  key: string;
  iso: string;
  venue: VenueKey;
  kind: RunKind;
}[];

/**
 * Everything the upcoming-races calendar needs, in the visitor's language —
 * shared by the homepage and the Calendar page so both show the same runs.
 */
export async function getRaceCalendar(locale: string) {
  const t = await getTranslations({ locale, namespace: "calendar" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const format = await getFormatter({ locale });

  const venues = {
    meydan: t("venues.meydan"),
    jebelali: t("venues.jebelali"),
    abudhabi: t("venues.abudhabi"),
    alain: t("venues.alain"),
    sharjah: t("venues.sharjah"),
  } satisfies Record<VenueKey, string>;

  const entries: CalendarEntry[] = CALENDAR_ENTRIES.map((entry) => ({
    ...entry,
    title: t(`races.${entry.key}.title`),
    horse: t(`races.${entry.key}.horse`),
  }));
  const chipDate = (
    iso: string,
    options: Pick<Intl.DateTimeFormatOptions, "day" | "month" | "weekday">,
  ) => format.dateTime(new Date(iso), { timeZone: "UTC", ...options });
  const chips: ChipEntry[] = entries.map((entry) => ({
    ...entry,
    weekday: chipDate(entry.iso, { weekday: "short" }),
    day: chipDate(entry.iso, { day: "numeric" }),
    month: chipDate(entry.iso, { month: "short" }),
  }));

  const labels: CalendarLabels = {
    openInNewTab: t("labels.openInNewTab"),
    comingSoon: tCommon("comingSoon"),
    raceCard: t("labels.raceCard"),
    race: t("labels.race"),
    trial: t("labels.trial"),
    seasonCalendar: t("labels.seasonCalendar"),
    previousMonth: t("labels.previousMonth"),
    nextMonth: t("labels.nextMonth"),
    meetings: t("labels.meetings"),
    noRuns: t("labels.noRuns"),
    legendRace: t("labels.legendRace"),
    legendTrial: t("labels.legendTrial"),
  };

  return {
    eyebrow: t("eyebrow"),
    heading: t("heading"),
    intro: t("intro"),
    cta: t("cta"),
    venues,
    entries,
    chips,
    labels,
  };
}
