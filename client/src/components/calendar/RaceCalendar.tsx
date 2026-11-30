import Image, { type StaticImageData } from "next/image";

import { Reveal } from "@/components/shared/Reveal";

import { RaceCalendarBoard } from "./RaceCalendarBoard";
import {
  type CalendarEntry,
  type CalendarLabels,
  type VenueKey,
} from "./venue-styles";
import { SiteLink } from "@/components/shared/SiteLink";
import { cn } from "@/lib/utils";

export function RaceCalendar({
  eyebrow,
  heading,
  intro,
  cta,
  venues,
  entries,
  labels,
  photos,
  oneDayAtATime,
  className,
}: {
  eyebrow: string;
  heading: string;
  intro: string;
  /** The "View race calendar" button — left out on the Calendar page itself. */
  cta?: string;
  venues: Record<VenueKey, string>;
  entries: CalendarEntry[];
  labels: CalendarLabels;
  photos: { image: StaticImageData; alt: string }[];
  /** Show only the picked race day (the Calendar page), not the whole month. */
  oneDayAtATime?: boolean;
  className?: string;
}) {
  return (
    <section className={cn("bg-background py-16 sm:py-20 lg:py-28", className)}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
          <Reveal className="flex flex-col items-start">
            <p className="font-serif text-lg text-accent italic">{eyebrow}</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {heading}
            </h2>
            <p className="mt-3 max-w-xl text-base text-muted-foreground">
              {intro}
            </p>
            {cta && (
              <SiteLink
                href="/calendar"
                className="mt-6 inline-flex h-11 shrink-0 items-center justify-center border border-primary px-6 text-sm font-semibold text-primary keep-light dark:bg-beige-50 dark:hover:bg-primary transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                {cta}
              </SiteLink>
            )}
          </Reveal>

          {/* Two of the owner's photos, from Meydan and Abu Dhabi, layered. The box
              keeps a 5:3 shape at every width, so both photos (4:3, 62% and 52%
              wide) always fit inside it and never spill onto the date cards. */}
          <Reveal delay={100} className="relative aspect-5/3 w-full max-w-xl">
            {photos.map((photo, i) => (
              <div
                key={photo.alt}
                className={cn(
                  "absolute aspect-4/3 overflow-hidden bg-navy-900/10",
                  i === 0
                    ? "start-0 top-0 w-[62%]"
                    : "end-0 bottom-0 z-10 w-[52%] border-4 border-background shadow-xl shadow-navy-900/15",
                )}
              >
                <Image
                  src={photo.image}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 1024px) 260px, (min-width: 640px) 360px, 62vw"
                  placeholder="blur"
                  className="object-cover"
                />
              </div>
            ))}
          </Reveal>
        </div>

        <Reveal delay={100} className="mt-10 lg:mt-12">
          <RaceCalendarBoard
            entries={entries}
            venues={venues}
            labels={labels}
            oneDayAtATime={oneDayAtATime}
          />
        </Reveal>
      </div>
    </section>
  );
}
