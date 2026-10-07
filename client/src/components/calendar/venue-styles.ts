// The types live with the calendar data in lib; re-exported for the components.
export type {
  CalendarEntry,
  CalendarLabels,
  CalendarRace,
  VenueKey,
} from "@/lib/race-calendar";
import type { VenueKey } from "@/lib/race-calendar";

export const VENUE_STYLES: Record<
  VenueKey,
  { dot: string; border: string; ring: string; onDot: string }
> = {
  meydan: {
    dot: "bg-navy-500",
    border: "border-navy-500",
    ring: "ring-navy-500",
    onDot: "text-white",
  },
  jebelali: {
    dot: "bg-olive-500",
    border: "border-olive-500",
    ring: "ring-olive-500",
    onDot: "text-white",
  },
  abudhabi: {
    dot: "bg-red-500",
    border: "border-red-500",
    ring: "ring-red-500",
    onDot: "text-white",
  },
  alain: {
    dot: "bg-navy-300",
    border: "border-navy-300",
    ring: "ring-navy-300",
    onDot: "text-navy-950",
  },
  sharjah: {
    dot: "bg-red-300",
    border: "border-red-300",
    ring: "ring-red-300",
    onDot: "text-navy-950",
  },
};
