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

export const VENUE_STYLES: Record<
  VenueKey,
  { dot: string; border: string; ring: string; onDot: string }
> = {
  meydan: { dot: "bg-navy-500", border: "border-navy-500", ring: "ring-navy-500", onDot: "text-white" },
  jebelali: { dot: "bg-olive-500", border: "border-olive-500", ring: "ring-olive-500", onDot: "text-white" },
  abudhabi: { dot: "bg-red-500", border: "border-red-500", ring: "ring-red-500", onDot: "text-white" },
  alain: { dot: "bg-navy-300", border: "border-navy-300", ring: "ring-navy-300", onDot: "text-navy-950" },
  sharjah: { dot: "bg-red-300", border: "border-red-300", ring: "ring-red-300", onDot: "text-navy-950" },
};
